import { z } from 'zod';

export const AI_ENABLED = false;

export const explainRequestSchema = z.object({
  templateId: z.string(),
  currency: z.string().min(3).max(3),
  locale: z.string().min(2).max(15),
  headlineLabel: z.string(),
  headlineValue: z.string(),
  insightMessage: z.string(),
});

export type ExplainRequest = z.infer<typeof explainRequestSchema>;

export interface ExplainResponse {
  headline: string;
  points: string[];
  considerations: string[];
  disclaimer: string;
}

export function getDeterministicExplanation(
  req: ExplainRequest,
): ExplainResponse {
  return {
    headline: `${req.headlineLabel}: ${req.headlineValue}`,
    points: [req.insightMessage],
    considerations: [
      'Verify recurring costs and taxes for your region.',
      'Revisit if your ownership duration changes.',
    ],
    disclaimer: 'Estimates based on your inputs.',
  };
}

export async function requestAiExplanation(
  req: ExplainRequest,
  endpointUrl?: string,
): Promise<ExplainResponse> {
  const parsed = explainRequestSchema.parse(req);
  if (!AI_ENABLED || !endpointUrl) {
    return getDeterministicExplanation(parsed);
  }
  try {
    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed),
    });
    if (!res.ok) {
      return getDeterministicExplanation(parsed);
    }
    return (await res.json()) as ExplainResponse;
  } catch {
    return getDeterministicExplanation(parsed);
  }
}
