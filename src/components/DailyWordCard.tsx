import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AudioButton } from '@/components/AudioButton';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { WordWithProgress } from '@/types/learning';
import { TOPIC_LABELS } from '@/types/vocabulary';

interface DailyWordCardProps {
  word: WordWithProgress;
  index: number;
  total: number;
  onToggleLearned: () => void;
  onToggleFavorite: () => void;
  onSwapWord: () => void;
}

export function DailyWordCard({
  word,
  index,
  total,
  onToggleLearned,
  onToggleFavorite,
  onSwapWord,
}: DailyWordCardProps) {
  const handleOpenDetails = () => {
    router.push({ pathname: '/word/[id]', params: { id: word.id } });
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.metaGroup}>
          <Text style={styles.topicLabel}>{TOPIC_LABELS[word.topic].en.toUpperCase()}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.pos}>{word.partOfSpeech}</Text>
        </View>
        <Text style={styles.counter}>
          {index + 1} / {total}
        </Text>
      </View>

      <Pressable onPress={handleOpenDetails} style={styles.wordBlock}>
        <Text style={styles.word}>{word.word}</Text>
        <Text style={styles.phonetic}>{word.phonetic}</Text>
      </Pressable>

      <View style={styles.audioRow}>
        <AudioButton text={word.word} />
        <AudioButton text={word.word} slow />
      </View>

      <View style={styles.divider} />

      <Text style={styles.meaning}>{word.meaningVi}</Text>

      <View style={styles.exampleBox}>
        <Text style={styles.exampleEn}>{word.exampleEn}</Text>
        <Text style={styles.exampleVi}>{word.exampleVi}</Text>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={onToggleLearned}
          style={({ pressed }) => [
            styles.primaryAction,
            word.isLearned && styles.learnedAction,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={word.isLearned ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={18}
            color={word.isLearned ? colors.learned : colors.surface}
          />
          <Text style={[styles.primaryActionText, word.isLearned && styles.learnedActionText]}>
            {word.isLearned ? 'Learned' : 'Mark Learned'}
          </Text>
        </Pressable>

        <Pressable
          onPress={onToggleFavorite}
          accessibilityLabel={word.isFavorite ? 'Remove favorite' : 'Save favorite'}
          style={({ pressed }) => [
            styles.iconAction,
            word.isFavorite && styles.favoriteAction,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={word.isFavorite ? 'star' : 'star-outline'}
            size={18}
            color={word.isFavorite ? colors.favorite : colors.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={onSwapWord}
          accessibilityLabel="Swap this word"
          style={({ pressed }) => [styles.iconAction, pressed && styles.pressed]}
        >
          <Ionicons name="swap-horizontal-outline" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <Pressable onPress={handleOpenDetails} style={({ pressed }) => [styles.detailLink, pressed && styles.pressed]}>
        <Text style={styles.detailLinkText}>View full details</Text>
        <Ionicons name="chevron-forward" size={15} color={colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  topicLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  dot: {
    color: colors.textTertiary,
  },
  pos: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  counter: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
  },
  wordBlock: {
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  word: {
    ...typography.display,
    color: colors.textPrimary,
  },
  phonetic: {
    ...typography.body,
    color: colors.textSecondary,
  },
  audioRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  meaning: {
    ...typography.title,
    color: colors.textPrimary,
  },
  exampleBox: {
    gap: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  exampleEn: {
    ...typography.body,
    color: colors.textPrimary,
  },
  exampleVi: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  learnedAction: {
    backgroundColor: colors.learnedSoft,
    borderWidth: 1,
    borderColor: colors.learned,
  },
  primaryActionText: {
    ...typography.bodyStrong,
    fontSize: 15,
    color: colors.surface,
  },
  learnedActionText: {
    color: colors.learned,
  },
  iconAction: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteAction: {
    backgroundColor: colors.favoriteSoft,
    borderColor: colors.favorite,
  },
  detailLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  detailLinkText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
