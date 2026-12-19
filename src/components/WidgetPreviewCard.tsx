import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '@/theme/tokens';
import type { WordWithProgress } from '@/types/learning';
import { TOPIC_LABELS } from '@/types/vocabulary';

export type WidgetPreviewSize = 'small' | 'medium' | 'large';

interface WidgetPreviewCardProps {
  size: WidgetPreviewSize;
  words: readonly WordWithProgress[];
  learnedCount: number;
  totalCount: number;
}

export function WidgetPreviewCard({
  size,
  words,
  learnedCount,
  totalCount,
}: WidgetPreviewCardProps) {
  const active = words[0];

  if (!active) {
    return (
      <View style={[styles.widgetBase, styles.small]}>
        <Text style={styles.brand}>DAILY ENGLISH</Text>
        <Text style={styles.emptyText}>All words mastered.</Text>
      </View>
    );
  }

  if (size === 'small') {
    return (
      <View style={[styles.widgetBase, styles.small]}>
        <View style={styles.topRow}>
          <Text style={styles.brand}>{TOPIC_LABELS[active.topic].en.toUpperCase()}</Text>
          <Text style={styles.slot}>1/{words.length}</Text>
        </View>
        <View style={styles.centerBlock}>
          <Text style={styles.smallWord} numberOfLines={1} adjustsFontSizeToFit>
            {active.word}
          </Text>
          <Text style={styles.smallPhonetic} numberOfLines={1}>
            {active.phonetic}
          </Text>
        </View>
        <Text style={styles.smallMeaning} numberOfLines={2}>
          {active.meaningVi}
        </Text>
      </View>
    );
  }

  if (size === 'medium') {
    return (
      <View style={[styles.widgetBase, styles.medium]}>
        <View style={styles.topRow}>
          <Text style={styles.brand}>
            {TOPIC_LABELS[active.topic].en.toUpperCase()} · {active.partOfSpeech}
          </Text>
          <Text style={styles.slot}>1/{words.length}</Text>
        </View>
        <View style={styles.mediumWordRow}>
          <Text style={styles.mediumWord}>{active.word}</Text>
          <Text style={styles.mediumPhonetic}>{active.phonetic}</Text>
        </View>
        <Text style={styles.mediumMeaning} numberOfLines={1}>
          {active.meaningVi}
        </Text>
        <View style={styles.divider} />
        <Text style={styles.example} numberOfLines={2}>
          {active.exampleEn}
        </Text>
      </View>
    );
  }

  const todayLearned = words.filter((word) => word.isLearned).length;

  return (
    <View style={[styles.widgetBase, styles.large]}>
      <View style={styles.topRow}>
        <Text style={styles.largeTitle}>Daily English</Text>
        <Text style={styles.slot}>
          {todayLearned}/{words.length} learned
        </Text>
      </View>
      <View style={styles.divider} />
      <View style={styles.largeList}>
        {words.slice(0, 5).map((item) => (
          <View key={item.id} style={styles.largeRow}>
            <View
              style={[
                styles.statusDot,
                item.isLearned ? styles.statusDotLearned : styles.statusDotPending,
              ]}
            />
            <View style={styles.largeRowText}>
              <View style={styles.largeWordLine}>
                <Text style={styles.largeWord}>{item.word}</Text>
                <Text style={styles.largePhonetic}>{item.phonetic}</Text>
              </View>
              <Text style={styles.largeMeaning} numberOfLines={1}>
                {item.meaningVi}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.divider} />
      <Text style={styles.footer}>
        {learnedCount} / {totalCount} B1 words mastered
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  widgetBase: {
    backgroundColor: colors.background,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  small: {
    width: 170,
    height: 170,
  },
  medium: {
    width: '100%',
    minHeight: 162,
    gap: spacing.xs + 2,
  },
  large: {
    width: '100%',
    gap: spacing.sm + 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    ...typography.label,
    fontSize: 10,
    color: colors.textTertiary,
  },
  slot: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textTertiary,
    fontWeight: '600',
  },
  centerBlock: {
    gap: 2,
  },
  smallWord: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  smallPhonetic: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  smallMeaning: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 17,
    color: colors.textPrimary,
  },
  mediumWordRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mediumWord: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  mediumPhonetic: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  mediumMeaning: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  example: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  largeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  largeList: {
    gap: spacing.sm + 2,
  },
  largeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotLearned: {
    backgroundColor: colors.learned,
  },
  statusDotPending: {
    backgroundColor: colors.border,
  },
  largeRowText: {
    flex: 1,
    gap: 1,
  },
  largeWordLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  largeWord: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  largePhonetic: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  largeMeaning: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  footer: {
    fontSize: 11,
    color: colors.textTertiary,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
