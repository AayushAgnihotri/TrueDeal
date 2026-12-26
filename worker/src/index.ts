export interface AiEnv {
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  ALLOWED_ORIGINS?: string;
  RATE_LIMIT_MAX?: string;
}

export interface ExplainPayload {
  templateId: string;
  currency: string;
  locale: string;
  headlineLabel: string;
  headlineValue: string;
  insightMessage: string;
}

export interface ExplainResponse {
  headline: string;
  points: string[];
  considerations: string[];
  disclaimer: string;
}

export interface AiProvider {
  explain(input: ExplainPayload): Promise<ExplainResponse>;
}

const MAX_BODY_BYTES = 8192;
const DEFAULT_ALLOWED_ORIGINS = [
  'https://truedeal.pages.dev',
  'http://localhost:8081',
  'http://localhost:19006',
];
const RATE_WINDOW_MS = 60_000;
const DEFAULT_RATE_LIMIT = 20;

const ipHits = new Map<string, { count: number; resetAt: number }>();

function getAllowedOrigins(env: AiEnv): string[] {
  if (!env.ALLOWED_ORIGINS) return DEFAULT_ALLOWED_ORIGINS;
  return env.ALLOWED_ORIGINS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildCorsHeaders(origin: string | null, env: AiEnv): HeadersInit {
  const allowed = getAllowedOrigins(env);
  if (!origin || !allowed.includes(origin)) {
    return { Vary: 'Origin' };
  }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function isOriginAllowed(origin: string | null, env: AiEnv): boolean {
  if (!origin) return true; // non-browser / same-origin server call
  return getAllowedOrigins(env).includes(origin);
}

function checkRateLimit(ip: string, env: AiEnv, now = Date.now()): boolean {
  const limit = Math.max(1, Number(env.RATE_LIMIT_MAX ?? DEFAULT_RATE_LIMIT));
  const entry = ipHits.get(ip);
  if (!entry || now >= entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function validateExplainPayload(raw: unknown): ExplainPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (
    typeof p.templateId !== 'string' ||
    p.templateId.length < 1 ||
    p.templateId.length > 40 ||
    typeof p.currency !== 'string' ||
    !/^[A-Z]{3}$/.test(p.currency) ||
    typeof p.locale !== 'string' ||
    p.locale.length < 2 ||
    p.locale.length > 20 ||
    typeof p.headlineLabel !== 'string' ||
    p.headlineLabel.length < 1 ||
    p.headlineLabel.length > 120 ||
    typeof p.headlineValue !== 'string' ||
    p.headlineValue.length < 1 ||
    p.headlineValue.length > 120 ||
    typeof p.insightMessage !== 'string' ||
    p.insightMessage.length < 1 ||
    p.insightMessage.length > 400
  ) {
    return null;
  }
  return {
    templateId: p.templateId,
    currency: p.currency,
    locale: p.locale,
    headlineLabel: p.headlineLabel,
    headlineValue: p.headlineValue,
    insightMessage: p.insightMessage,
  };
}

function isValidExplainResponse(raw: unknown): raw is ExplainResponse {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.headline === 'string' &&
    Array.isArray(r.points) &&
    r.points.every((x) => typeof x === 'string') &&
    Array.isArray(r.considerations) &&
    r.considerations.every((x) => typeof x === 'string') &&
    typeof r.disclaimer === 'string'
  );
}

export class MockProvider implements AiProvider {
  async explain(input: ExplainPayload): Promise<ExplainResponse> {
    return {
      headline: `${input.headlineLabel}: ${input.headlineValue}`,
      points: [input.insightMessage],
      considerations: [
        'Consider non-financial comfort and reliability.',
        'Check local taxes and warranty terms.',
      ],
      disclaimer: 'Estimates based on your inputs.',
    };
  }
}

export class GroqProvider implements AiProvider {
  constructor(
    private readonly apiKey: string,
    private readonly model = 'llama-3.1-8b-instant',
  ) {}

  async explain(input: ExplainPayload): Promise<ExplainResponse> {
    const systemPrompt =
      "You are TrueDeal's explanation assistant. Only use numbers present in the input. Explain the trade-off in plain language (<=60 words) and output ONLY valid JSON: {\"headline\": string, \"points\": string[], \"considerations\": string[], \"disclaimer\": string}.";

    const response = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.2,
          max_tokens: 300,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: JSON.stringify(input) },
          ],
        }),
      },
    );

    if (!response.ok) {
      return new MockProvider().explain(input);
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      return new MockProvider().explain(input);
    }
    const parsed: unknown = JSON.parse(content);
    if (!isValidExplainResponse(parsed)) {
      return new MockProvider().explain(input);
    }
    return parsed;
  }
}

const worker = {
  async fetch(request: Request, env: AiEnv): Promise<Response> {
    const origin = request.headers.get('Origin');
    const corsHeaders = buildCorsHeaders(origin, env);

    if (!isOriginAllowed(origin, env)) {
      return new Response(JSON.stringify({ error: 'Origin not allowed' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: corsHeaders,
      });
    }

    const contentLength = Number(request.headers.get('Content-Length') ?? 0);
    if (contentLength > MAX_BODY_BYTES) {
      return new Response(JSON.stringify({ error: 'Payload too large' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const clientIp =
      request.headers.get('CF-Connecting-IP') ??
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
      'unknown';

    if (!checkRateLimit(clientIp, env)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': '60',
          ...corsHeaders,
        },
      });
    }

    try {
      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return new Response(JSON.stringify({ error: 'Payload too large' }), {
          status: 413,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        });
      }

      const rawJson: unknown = JSON.parse(rawText);
      const payload = validateExplainPayload(rawJson);
      if (!payload) {
        return new Response(JSON.stringify({ error: 'Invalid payload' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        });
      }

      const provider: AiProvider = env.GROQ_API_KEY
        ? new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL)
        : new MockProvider();
      const result = await provider.explain(payload);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'X-Content-Type-Options': 'nosniff',
          ...corsHeaders,
        },
      });
    } catch {
      return new Response(
        JSON.stringify({ error: 'Malformed JSON request' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json', ...corsHeaders },
        },
      );
    }
  },
};

export default worker;
