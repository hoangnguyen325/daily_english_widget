import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProgressBar } from '@/components/ProgressBar';
import { WordRow } from '@/components/WordRow';
import { useDailySetStore } from '@/store/useDailySetStore';
import { useVocabularyStore } from '@/store/useVocabularyStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import { TOPIC_LABELS } from '@/types/vocabulary';

type DetailTab = 'favorites' | 'history';

export default function ProgressScreen() {
  const progress = useDailySetStore((state) => state.progress);
  const history = useDailySetStore((state) => state.history);
  const words = useVocabularyStore((state) => state.words);

  const [detailTab, setDetailTab] = useState<DetailTab>('favorites');

  const favorites = useMemo(
    () => words.filter((word) => word.isFavorite),
    [words],
  );

  const overallRatio =
    progress && progress.totalWords > 0
      ? progress.learnedWords / progress.totalWords
      : 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Progress</Text>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>B1 MASTERY</Text>
              <Text style={styles.heroValue}>
                {progress?.learnedWords ?? 0}
                <Text style={styles.heroTotal}> / {progress?.totalWords ?? 500}</Text>
              </Text>
            </View>
            <Text style={styles.heroPercent}>{progress?.percentage ?? 0}%</Text>
          </View>

          <ProgressBar value={overallRatio} tone="learned" height={8} />

          <View style={styles.metricsRow}>
            <View style={styles.metric}>
              <Text style={styles.metricNumber}>{progress?.currentStreakDays ?? 0}</Text>
              <Text style={styles.metricLabel}>Day streak</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.metricNumber}>{progress?.todayLearnedCount ?? 0}</Text>
              <Text style={styles.metricLabel}>Learned today</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metric}>
              <Text style={styles.metricNumber}>{progress?.favoriteWords ?? 0}</Text>
              <Text style={styles.metricLabel}>Favorites</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Topics</Text>
          <View style={styles.topicsList}>
            {(progress?.byTopic ?? []).map((item) => (
              <View key={item.topic} style={styles.topicRow}>
                <View style={styles.topicHeader}>
                  <Text style={styles.topicName}>{TOPIC_LABELS[item.topic].en}</Text>
                  <Text style={styles.topicCount}>
                    {item.learnedCount} / {item.totalCount}
                  </Text>
                </View>
                <ProgressBar
                  value={item.totalCount > 0 ? item.learnedCount / item.totalCount : 0}
                  tone={item.percentage >= 100 ? 'learned' : 'accent'}
                />
              </View>
            ))}
          </View>
        </View>

        <View style={styles.segmentContainer}>
          <Pressable
            onPress={() => setDetailTab('favorites')}
            style={[
              styles.segmentButton,
              detailTab === 'favorites' && styles.segmentButtonActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                detailTab === 'favorites' && styles.segmentTextActive,
              ]}
            >
              Favorites ({favorites.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setDetailTab('history')}
            style={[
              styles.segmentButton,
              detailTab === 'history' && styles.segmentButtonActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                detailTab === 'history' && styles.segmentTextActive,
              ]}
            >
              Daily History ({history.length})
            </Text>
          </Pressable>
        </View>

        {detailTab === 'favorites' ? (
          favorites.length > 0 ? (
            <View>
              {favorites.map((word) => (
                <WordRow key={word.id} word={word} showDivider />
              ))}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                Star any word to keep it here for quick review.
              </Text>
            </View>
          )
        ) : history.length > 0 ? (
          <View style={styles.historyList}>
            {history.map((day) => (
              <View key={day.date} style={styles.historyCard}>
                <View style={styles.historyHeader}>
                  <Text style={styles.historyDate}>{day.date}</Text>
                  <Text style={styles.historyCount}>
                    {day.learnedCount} / {day.totalCount} learned
                  </Text>
                </View>
                <View style={styles.historyWords}>
                  {day.words.map((word) => (
                    <WordRow key={`${day.date}:${word.id}`} word={word} showDivider />
                  ))}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>Your daily vocabulary history will appear here.</Text>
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
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  heroLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  heroValue: {
    ...typography.display,
    color: colors.textPrimary,
  },
  heroTotal: {
    ...typography.title,
    color: colors.textTertiary,
    fontWeight: '400',
  },
  heroPercent: {
    ...typography.title,
    color: colors.learned,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricNumber: {
    ...typography.title,
    fontSize: 20,
    color: colors.textPrimary,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 18,
    color: colors.textPrimary,
  },
  topicsList: {
    gap: spacing.md,
  },
  topicRow: {
    gap: spacing.xs + 2,
  },
  topicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  topicName: {
    ...typography.caption,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  topicCount: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  segmentContainer: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.sm,
  },
  segmentButtonActive: {
    backgroundColor: colors.accent,
  },
  segmentText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.surface,
  },
  historyList: {
    gap: spacing.lg,
  },
  historyCard: {
    gap: spacing.sm,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  historyDate: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  historyCount: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  historyWords: {
    gap: 0,
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
