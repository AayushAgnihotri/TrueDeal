import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react-native';
import { formatMoney } from '@/src/engine';
import {
  EvaluatedAlternative,
  StudioEvaluationResult,
} from '@/src/engine/decisionStudio';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';
import { Pill } from './Pill';

interface StudioMatrixProps {
  evaluation: StudioEvaluationResult;
  currency: string;
  locale: string;
}

export function StudioMatrix({
  evaluation,
  currency,
  locale,
}: StudioMatrixProps) {
  const { colors } = useTheme();

  const renderRiskBadge = (risk: EvaluatedAlternative['riskIndicator']) => {
    const label =
      risk === 'unknown' ? 'Risk: Unknown' : `Risk: ${risk.toUpperCase()}`;
    const tone =
      risk === 'low' ? 'success' : risk === 'high' ? 'accent' : 'neutral';
    return <Pill label={label} tone={tone} />;
  };

  return (
    <View style={styles.wrap}>
      {evaluation.leadersDiffer ? (
        <Card style={styles.tradeOffBanner}>
          <View style={styles.bannerRow}>
            <AlertTriangle size={16} color={colors.accent} />
            <Text
              style={[
                styles.bannerTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Financial vs. Priority Trade-Off
            </Text>
          </View>
          {evaluation.keyTradeOffs.map((t) => (
            <Text
              key={t}
              style={[
                styles.bannerText,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              {t}
            </Text>
          ))}
        </Card>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.matrixScroll}
      >
        {evaluation.alternatives.map((alt) => {
          const isPrefLeader = alt.id === evaluation.preferenceLeaderId;
          const isFinLeader = alt.id === evaluation.financialLeaderId;
          return (
            <Card
              key={alt.id}
              variant={isPrefLeader ? 'instrument' : 'default'}
              style={styles.altCol}
            >
              <View style={styles.altHeader}>
                <Text
                  style={[
                    styles.altName,
                    {
                      color: isPrefLeader
                        ? colors.textOnInstrument
                        : colors.text,
                      fontFamily: typography.fonts.bold,
                    },
                  ]}
                >
                  {alt.name}
                </Text>
                <View style={styles.badgeRow}>
                  {isPrefLeader ? (
                    <Pill label="PRIORITY LEAD" tone="accent" />
                  ) : null}
                  {isFinLeader ? (
                    <Pill label="LOWEST NET COST" tone="success" />
                  ) : null}
                  {renderRiskBadge(alt.riskIndicator)}
                </View>
              </View>

              {/* Strict separation: Financial Impact vs Preference Score */}
              <View
                style={[
                  styles.splitBox,
                  {
                    borderColor: isPrefLeader ? '#2E3330' : colors.border,
                    backgroundColor: isPrefLeader
                      ? '#1E2220'
                      : colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionTag,
                    {
                      color: isPrefLeader
                        ? colors.textMutedOnInstrument
                        : colors.textMuted,
                      fontFamily: typography.fonts.semibold,
                    },
                  ]}
                >
                  FINANCIAL IMPACT (OBJECTIVE)
                </Text>
                {alt.financialKnown && alt.netFinancialCost !== null ? (
                  <>
                    <Text
                      style={[
                        styles.bigFigure,
                        {
                          color: isPrefLeader
                            ? colors.textOnInstrument
                            : colors.text,
                          fontFamily: typography.fonts.bold,
                        },
                      ]}
                    >
                      {formatMoney(alt.netFinancialCost, currency, locale)}
                    </Text>
                    <Text
                      style={[
                        styles.subFigure,
                        {
                          color: isPrefLeader
                            ? colors.textMutedOnInstrument
                            : colors.textMuted,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      {formatMoney(alt.monthlyNetCost, currency, locale)}/mo net
                      · Cost {formatMoney(alt.totalCost, currency, locale)}
                    </Text>
                  </>
                ) : (
                  <Text
                    style={[
                      styles.missingText,
                      {
                        color: colors.accent,
                        fontFamily: typography.fonts.medium,
                      },
                    ]}
                  >
                    Incomplete: missing{' '}
                    {alt.missingFinancialFields.join(', ') || 'financial inputs'}
                  </Text>
                )}
              </View>

              <View
                style={[
                  styles.splitBox,
                  {
                    borderColor: isPrefLeader ? '#2E3330' : colors.border,
                    backgroundColor: isPrefLeader
                      ? '#1E2220'
                      : colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sectionTag,
                    {
                      color: isPrefLeader
                        ? colors.textMutedOnInstrument
                        : colors.textMuted,
                      fontFamily: typography.fonts.semibold,
                    },
                  ]}
                >
                  WEIGHTED PREFERENCE (SUBJECTIVE)
                </Text>
                {alt.preferenceScore !== null ? (
                  <>
                    <Text
                      style={[
                        styles.bigFigure,
                        {
                          color: colors.accent,
                          fontFamily: typography.fonts.bold,
                        },
                      ]}
                    >
                      {alt.preferenceScore} / 100
                    </Text>
                    <Text
                      style={[
                        styles.subFigure,
                        {
                          color: isPrefLeader
                            ? colors.textMutedOnInstrument
                            : colors.textMuted,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      Based on {alt.knownCriteriaCoveragePct}% weight coverage
                    </Text>
                  </>
                ) : (
                  <Text
                    style={[
                      styles.missingText,
                      {
                        color: colors.accent,
                        fontFamily: typography.fonts.medium,
                      },
                    ]}
                  >
                    No criteria scored yet
                  </Text>
                )}
              </View>

              {/* Criteria Breakdown */}
              <View style={styles.breakdownList}>
                {alt.criterionBreakdown.map((b) => (
                  <View key={b.criterionId} style={styles.critRow}>
                    <View style={styles.critLabelRow}>
                      <Text
                        style={[
                          styles.critLabel,
                          {
                            color: isPrefLeader
                              ? colors.textOnInstrument
                              : colors.text,
                            fontFamily: typography.fonts.medium,
                          },
                        ]}
                      >
                        {b.label}
                      </Text>
                      <Text
                        style={[
                          styles.critVal,
                          {
                            color: b.isMissing
                              ? colors.accent
                              : isPrefLeader
                                ? colors.textMutedOnInstrument
                                : colors.textMuted,
                            fontFamily: typography.fonts.semibold,
                          },
                        ]}
                      >
                        {b.isMissing ? 'Missing' : `${b.rawScore}/100`}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.barTrack,
                        {
                          backgroundColor: isPrefLeader
                            ? '#2B302E'
                            : colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.barFill,
                          {
                            width: `${b.rawScore ?? 0}%`,
                            backgroundColor: isPrefLeader
                              ? colors.accent
                              : colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>

              {/* Why it leads & Pros/Cons */}
              {alt.topDrivers.length > 0 ? (
                <View style={styles.notesBlock}>
                  <Text
                    style={[
                      styles.sectionTag,
                      {
                        color: isPrefLeader
                          ? colors.textMutedOnInstrument
                          : colors.textMuted,
                        fontFamily: typography.fonts.semibold,
                      },
                    ]}
                  >
                    KEY DRIVERS
                  </Text>
                  {alt.topDrivers.map((d) => (
                    <View key={d} style={styles.bulletRow}>
                      <CheckCircle2 size={13} color={colors.success} />
                      <Text
                        style={[
                          styles.bulletText,
                          {
                            color: isPrefLeader
                              ? colors.textOnInstrument
                              : colors.text,
                            fontFamily: typography.fonts.regular,
                          },
                        ]}
                      >
                        {d}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              {alt.pros.length > 0 || alt.cons.length > 0 ? (
                <View style={styles.notesBlock}>
                  {alt.pros.map((p, idx) => (
                    <Text
                      key={`pro-${idx}`}
                      style={[
                        styles.bulletText,
                        {
                          color: colors.success,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      + {p}
                    </Text>
                  ))}
                  {alt.cons.map((c, idx) => (
                    <Text
                      key={`con-${idx}`}
                      style={[
                        styles.bulletText,
                        {
                          color: colors.danger,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      − {c}
                    </Text>
                  ))}
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>

      {evaluation.uncertainties.length > 0 ? (
        <Card style={styles.uncertaintyCard}>
          <View style={styles.bannerRow}>
            <ShieldAlert size={16} color={colors.accent} />
            <Text
              style={[
                styles.bannerTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Missing & Uncertain Data
            </Text>
          </View>
          {evaluation.uncertainties.map((u) => (
            <Text
              key={u}
              style={[
                styles.bannerText,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              • {u}
            </Text>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing[3],
  },
  tradeOffBanner: {
    gap: spacing[1],
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  bannerTitle: {
    fontSize: typography.sizes.sm,
  },
  bannerText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  matrixScroll: {
    gap: spacing[3],
    paddingBottom: spacing[2],
  },
  altCol: {
    width: 290,
    gap: spacing[3],
  },
  altHeader: {
    gap: spacing[2],
  },
  altName: {
    fontSize: typography.sizes.lg,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[1],
  },
  splitBox: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: 2,
  },
  sectionTag: {
    fontSize: 10,
    letterSpacing: 0.9,
  },
  bigFigure: {
    fontSize: typography.sizes.xl,
    fontVariant: ['tabular-nums'],
  },
  subFigure: {
    fontSize: typography.sizes.xs,
  },
  missingText: {
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  breakdownList: {
    gap: spacing[2],
  },
  critRow: {
    gap: 4,
  },
  critLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  critLabel: {
    fontSize: typography.sizes.xs,
    flex: 1,
  },
  critVal: {
    fontSize: typography.sizes.xs,
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
  notesBlock: {
    gap: 4,
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: 'rgba(128,128,128,0.16)',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  bulletText: {
    fontSize: typography.sizes.xs,
    flex: 1,
  },
  uncertaintyCard: {
    gap: spacing[1],
  },
});
