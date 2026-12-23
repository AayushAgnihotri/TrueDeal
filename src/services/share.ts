import { Platform, Share } from 'react-native';

export interface SharePayload {
  title: string;
  headlineLabel: string;
  headlineValue: string;
  insight: string;
  winnerLabel?: string;
}

export function buildShareSummaryText(payload: SharePayload): string {
  const lines = [
    `TrueDeal — ${payload.title}`,
    `${payload.headlineLabel}: ${payload.headlineValue}`,
    payload.winnerLabel ? `Winner: ${payload.winnerLabel}` : null,
    payload.insight,
    'Calculated with TrueDeal (offline, private)',
  ].filter(Boolean);
  return lines.join('\n');
}

export async function shareSummaryText(
  payload: SharePayload,
): Promise<'shared' | 'copied' | 'failed'> {
  const message = buildShareSummaryText(payload);

  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: payload.title, text: message });
        return 'shared';
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message);
        return 'copied';
      }
    } catch {
      return 'failed';
    }
    return 'failed';
  }

  try {
    await Share.share({ message, title: payload.title });
    return 'shared';
  } catch {
    return 'failed';
  }
}
