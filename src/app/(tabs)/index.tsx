import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DailyWordCard } from '@/components/DailyWordCard';
import { ProgressBar } from '@/components/ProgressBar';
import { WordRow } from '@/components/WordRow';
import { toggleWordFavorite, toggleWordLearned } from '@/store/learningActions';
import { useDailySetStore } from '@/store/useDailySetStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import { formatLocalDate, parseLocalDateKey } from '@/utils/date';

function formatReadableDate(dateKey: string): string {
  try {
    return parseLocalDateKey(dateKey).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateKey;
  }
}

export default function TodayScreen() {
  const dailySet = useDailySetStore((state) => state.dailySet);
  const progress = useDailySetStore((state) => state.progress);
  const isLoading = useDailySetStore((state) => state.isLoading);
  const swapWord = useDailySetStore((state) => state.swapWord);
  const regenerateToday = useDailySetStore((state) => state.regenerateToday);
  const loadToday = useDailySetStore((state) => state.loadToday);

  const [selectedIndex, setSelectedIndex] = useState(0);

  const words = dailySet?.words ?? [];
  const dateKey = dailySet?.date ?? formatLocalDate();
  const safeIndex = words.length > 0 ? Math.min(selectedIndex, words.length - 1) : 0;
  const activeWord = words[safeIndex] ?? null;
  const ratio =
    dailySet && dailySet.totalCount > 0 ? dailySet.learnedCount / dailySet.totalCount : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.dateLabel}>{formatReadableDate(dateKey).toUpperCase()}</Text>
            <Text style={styles.title}>Daily English</Text>
          </View>

          {progress && progress.currentStreakDays > 0 ? (
            <View style={styles.streakBadge}>
              <Ionicons name="flame-outline" size={14} color={colors.favorite} />
              <Text style={styles.streakText}>{progress.currentStreakDays}d</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryTitle}>Today’s goal</Text>
            <Text style={styles.summaryCount}>
              {dailySet ? `${dailySet.learnedCount} / ${dailySet.totalCount}` : '0 / 5'} learned
            </Text>
          </View>
          <ProgressBar value={ratio} tone={ratio >= 1 ? 'learned' : 'accent'} />
        </View>

        {words.length > 0 ? (
          <>
            <View style={styles.selectorRow}>
              {words.map((item, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setSelectedIndex(idx)}
                    style={[
                      styles.indexPill,
                      isSelected && styles.indexPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.indexText,
                        isSelected && styles.indexTextActive,
                      ]}
                    >
                      {idx + 1}
                    </Text>
                    <View
                      style={[
                        styles.indexDot,
                        item.isLearned
                          ? styles.indexDotLearned
                          : isSelected
                            ? styles.indexDotActive
                            : styles.indexDotPending,
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>

            {activeWord ? (
              <DailyWordCard
                word={activeWord}
                index={safeIndex}
                total={words.length}
                onToggleLearned={() => {
                  void toggleWordLearned(activeWord.id, dateKey);
                }}
                onToggleFavorite={() => {
                  void toggleWordFavorite(activeWord.id, dateKey);
                }}
                onSwapWord={() => {
                  void swapWord(activeWord.id, dateKey);
                }}
              />
            ) : null}

            <View style={styles.listSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today’s 5 words</Text>
                <Pressable
                  onPress={() => {
                    void regenerateToday(dateKey);
                  }}
                  disabled={isLoading}
                  style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}
                >
                  <Ionicons name="refresh-outline" size={14} color={colors.textSecondary} />
                  <Text style={styles.refreshText}>Refresh Unlearned</Text>
                </Pressable>
              </View>

              {words.map((word) => (
                <WordRow key={word.id} word={word} showDivider />
              ))}
            </View>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name={dailySet?.isAllMastered ? 'checkmark-circle' : 'book-outline'}
              size={36}
              color={dailySet?.isAllMastered ? colors.learned : colors.textTertiary}
            />
            <Text style={styles.emptyTitle}>
              {dailySet?.isAllMastered
                ? 'All 500 B1 words learned'
                : 'No daily words ready yet'}
            </Text>
            <Text style={styles.emptyBody}>
              {dailySet?.isAllMastered
                ? 'Browse the Vocabulary tab to review favorites or revisit any word.'
                : 'Tap below to load today’s vocabulary set.'}
            </Text>
            {!dailySet?.isAllMastered ? (
              <Pressable
                onPress={() => {
                  void loadToday(dateKey);
                }}
                style={({ pressed }) => [styles.reloadBtn, pressed && styles.pressed]}
              >
                <Text style={styles.reloadText}>Load Today’s Words</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  headerText: {
    gap: 2,
  },
  dateLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.favoriteSoft,
  },
  streakText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.favorite,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    ...typography.bodyStrong,
    fontSize: 14,
    color: colors.textPrimary,
  },
  summaryCount: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  selectorRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  indexPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  indexPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  indexText: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  indexTextActive: {
    color: colors.surface,
  },
  indexDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  indexDotLearned: {
    backgroundColor: colors.learned,
  },
  indexDotActive: {
    backgroundColor: colors.surface,
    opacity: 0.4,
  },
  indexDotPending: {
    backgroundColor: colors.border,
  },
  listSection: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 18,
    color: colors.textPrimary,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  refreshText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  reloadBtn: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  reloadText: {
    ...typography.bodyStrong,
    color: colors.surface,
  },
  pressed: {
    opacity: 0.72,
  },
});
