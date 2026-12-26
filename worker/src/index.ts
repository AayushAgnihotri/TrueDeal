export interface AiEnv {
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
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
    return JSON.parse(content) as ExplainResponse;
  }
}

const worker = {
  async fetch(request: Request, env: AiEnv): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }
    try {
      const payload = (await request.json()) as ExplainPayload;
      const provider: AiProvider = env.GROQ_API_KEY
        ? new GroqProvider(env.GROQ_API_KEY, env.GROQ_MODEL)
        : new MockProvider();
      const result = await provider.explain(payload);
      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch {
      return new Response(
        JSON.stringify({
          headline: 'Explanation unavailable',
          points: [],
          considerations: [],
          disclaimer: 'Estimates based on your inputs.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
  },
};

export default worker;
