import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AudioButton } from '@/components/AudioButton';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { WordWithProgress } from '@/types/learning';

interface WordRowProps {
  word: WordWithProgress;
  showDivider?: boolean;
}

export function WordRow({ word, showDivider = false }: WordRowProps) {
  const handleOpen = () => {
    router.push({ pathname: '/word/[id]', params: { id: word.id } });
  };

  return (
    <Pressable
      onPress={handleOpen}
      accessibilityRole="button"
      accessibilityLabel={`Open ${word.word}`}
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.divider,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.word}>{word.word}</Text>
          <Text style={styles.phonetic}>{word.phonetic}</Text>
          <Text style={styles.pos}>{word.partOfSpeech}</Text>
        </View>
        <Text style={styles.meaning} numberOfLines={1}>
          {word.meaningVi}
        </Text>
      </View>

      <View style={styles.actions}>
        {word.isFavorite ? (
          <Ionicons name="star" size={16} color={colors.favorite} />
        ) : null}
        {word.isLearned ? (
          <Ionicons name="checkmark-circle" size={18} color={colors.learned} />
        ) : null}
        <AudioButton text={word.word} compact />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  divider: {
    marginBottom: spacing.sm,
  },
  pressed: {
    opacity: 0.72,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  word: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  phonetic: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  pos: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  meaning: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
