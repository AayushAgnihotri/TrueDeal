/// <reference types="jest" />

import { requestAiExplanation } from '../ai';
import { buildShareSummaryText } from '../share';
import {
  computeMoneySavedSummary,
  CURRENT_SCHEMA_VERSION,
  ENGINE_VERSION,
  exportHistoryCsv,
  exportHistoryJson,
  HistoryItem,
  migrateHistoryItem,
  parseImportedHistoryJson,
} from '../storage';

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
  Share: { share: jest.fn() },
}));

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

describe('storage & share services', () => {
  it('exports and re-imports history JSON cleanly', () => {
    const sample: HistoryItem[] = [
      {
        id: 'abc-123',
        templateId: 'device',
        title: 'My Phone',
        createdAt: '2026-12-23T00:00:00Z',
        updatedAt: '2026-12-23T00:00:00Z',
        optionAName: 'Device',
        optionBName: '',
        inputs: { a: { purchasePrice: 65000 } },
        resultSnapshot: {
          headlineLabel: 'True Cost / month',
          headlineValue: '₹1,583.33',
        },
        engineVersion: ENGINE_VERSION,
      },
    ];

    const json = exportHistoryJson(sample);
    const parsed = parseImportedHistoryJson(json);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBe('abc-123');
    expect(parsed[0].title).toBe('My Phone');
  });

  it('rejects invalid backup JSON and filters malformed items', () => {
    expect(() => parseImportedHistoryJson('{"hello":"world"}')).toThrow(
      'Invalid TrueDeal backup format.',
    );

    const mixed = JSON.stringify({
      items: [
        { id: 'bad-1', templateId: 'unknown', inputs: { a: {} } },
        { id: 'bad-2', templateId: 'device', inputs: {} },
      ],
    });
    expect(parseImportedHistoryJson(mixed)).toHaveLength(0);
  });

  it('builds share summary text without empty lines', () => {
    const text = buildShareSummaryText({
      title: 'Job Offer A vs B',
      headlineLabel: 'Net Value',
      headlineValue: '$5,000',
      winnerLabel: 'Job B Wins',
      insight: 'If your time is worth more than $25/hr, Job B is better.',
    });
    expect(text).toContain('TrueDeal — Job Offer A vs B');
    expect(text).toContain('Winner: Job B Wins');
  });

  it('exports RFC-4180 CSV and returns deterministic AI fallback', async () => {
    const csv = exportHistoryCsv([
      {
        id: '1',
        templateId: 'device',
        title: 'Phone, "Pro"',
        createdAt: '2026-12-23T00:00:00Z',
        updatedAt: '2026-12-23T00:00:00Z',
        pinned: true,
        optionAName: 'Device',
        optionBName: '',
        inputs: { a: { purchasePrice: 1000 } },
        resultSnapshot: {
          headlineLabel: 'True Cost / month',
          headlineValue: '$25.00',
        },
        engineVersion: ENGINE_VERSION,
      },
    ]);
    expect(csv).toContain('"Phone, ""Pro"""');
    expect(csv).toContain('true');

    const ai = await requestAiExplanation({
      templateId: 'device',
      currency: 'USD',
      locale: 'en-US',
      headlineLabel: 'True Cost / month',
      headlineValue: '$25.00',
      insightMessage: 'Resale offsets 25%.',
    });
    expect(ai.headline).toBe('True Cost / month: $25.00');

    const v1Item: HistoryItem = {
      id: 'old-1',
      templateId: 'device',
      title: 'Legacy Item',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      optionAName: 'Device',
      optionBName: '',
      inputs: { a: { purchasePrice: 500 } },
      resultSnapshot: { headlineLabel: 'Cost', headlineValue: '$10' },
      engineVersion: '1.0.0',
    };
    const migrated = migrateHistoryItem(v1Item);
    expect(migrated.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.pinned).toBe(false);

    const summary = computeMoneySavedSummary([
      {
        ...migrated,
        followUp: { status: 'chose_b', actualSavings: 250 },
      },
      {
        ...migrated,
        id: 'old-2',
        followUp: { status: 'pending', actualSavings: 0 },
      },
    ]);
    expect(summary.totalSaved).toBe(250);
    expect(summary.followedUpCount).toBe(1);
  });
});
