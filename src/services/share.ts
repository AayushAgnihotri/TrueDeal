import type { ComponentRef, RefObject } from 'react';
import { Platform, Share, View } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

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

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
}

export async function exportShareCardPng(
  payload: SharePayload,
  cardRef?: RefObject<ComponentRef<typeof View> | null>,
): Promise<'downloaded' | 'shared' | 'failed'> {
  if (Platform.OS === 'web') {
    try {
      if (typeof document === 'undefined') return 'failed';
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 'failed';

      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 1080, 1350);

      // Card container
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.fillRect(64, 64, 952, 1222);
      ctx.strokeRect(64, 64, 952, 1222);

      // Brand header
      ctx.fillStyle = '#0F766E';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('TrueDeal', 120, 160);

      // Title & headline
      ctx.fillStyle = '#64748B';
      ctx.font = '600 36px sans-serif';
      ctx.fillText(payload.title, 120, 320);

      ctx.font = '400 28px sans-serif';
      ctx.fillText(payload.headlineLabel, 120, 420);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 88px sans-serif';
      ctx.fillText(payload.headlineValue, 120, 520);

      let nextY = 610;
      if (payload.winnerLabel) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(120, nextY - 46, 360, 64);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(payload.winnerLabel, 144, nextY - 4);
        nextY += 90;
      }

      ctx.fillStyle = '#0F172A';
      ctx.font = '500 34px sans-serif';
      wrapCanvasText(ctx, payload.insight, 120, nextY, 840, 48);

      // Footer
      ctx.fillStyle = '#64748B';
      ctx.font = '400 26px sans-serif';
      ctx.fillText(
        'Calculated with TrueDeal · Know the real cost.',
        120,
        1210,
      );

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `truedeal-${Date.now()}.png`;
      link.click();
      return 'downloaded';
    } catch {
      return 'failed';
    }
  }

  try {
    if (!cardRef?.current) return 'failed';
    const uri = await captureRef(cardRef as Parameters<typeof captureRef>[0], {
      format: 'png',
      quality: 1,
    });
    const available = await Sharing.isAvailableAsync();
    if (!available) return 'failed';
    await Sharing.shareAsync(uri, {
      mimeType: 'image/png',
      dialogTitle: payload.title,
    });
    return 'shared';
  } catch {
    return 'failed';
  }
}
