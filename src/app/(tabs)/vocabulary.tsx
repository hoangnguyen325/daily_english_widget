import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopicChip } from '@/components/TopicChip';
import { WordRow } from '@/components/WordRow';
import { filterWords, useVocabularyStore } from '@/store/useVocabularyStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { WordStatusFilter } from '@/types/learning';
import { TOPICS, TOPIC_LABELS } from '@/types/vocabulary';

const STATUS_OPTIONS: { key: WordStatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'unlearned', label: 'Unlearned' },
  { key: 'learned', label: 'Learned' },
  { key: 'favorites', label: 'Favorites' },
];

export default function VocabularyScreen() {
  const words = useVocabularyStore((state) => state.words);
  const filter = useVocabularyStore((state) => state.filter);
  const setQuery = useVocabularyStore((state) => state.setQuery);
  const setTopic = useVocabularyStore((state) => state.setTopic);
  const setStatus = useVocabularyStore((state) => state.setStatus);
  const resetFilter = useVocabularyStore((state) => state.resetFilter);

  const filtered = useMemo(() => filterWords(words, filter), [words, filter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.topSection}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Vocabulary</Text>
          <Text style={styles.count}>
            {filtered.length} / {words.length}
          </Text>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={colors.textTertiary} />
          <TextInput
            value={filter.query}
            onChangeText={setQuery}
            placeholder="Search English or Vietnamese..."
            placeholderTextColor={colors.textTertiary}
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {filter.query.length > 0 ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          <TopicChip
            label="All topics"
            active={filter.topic === 'all'}
            onPress={() => setTopic('all')}
          />
          {TOPICS.map((topic) => (
            <TopicChip
              key={topic}
              label={TOPIC_LABELS[topic].en}
              active={filter.topic === topic}
              onPress={() => setTopic(topic)}
            />
          ))}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statusRow}
        >
          {STATUS_OPTIONS.map((option) => (
            <TopicChip
              key={option.key}
              label={option.label}
              active={filter.status === option.key}
              onPress={() => setStatus(option.key)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <WordRow word={item} showDivider />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={16}
        maxToRenderPerBatch={16}
        windowSize={7}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No matching words</Text>
            <Pressable onPress={resetFilter} style={styles.resetButton}>
              <Text style={styles.resetText}>Clear filters</Text>
            </Pressable>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  count: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    fontSize: 15,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  chipRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  statusRow: {
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.md,
  },
  emptyTitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resetButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  resetText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
