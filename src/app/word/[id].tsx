import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AudioButton } from '@/components/AudioButton';
import { getServices } from '@/services/container';
import {
  recordWordViewed,
  toggleWordFavorite,
  toggleWordLearned,
} from '@/store/learningActions';
import { useVocabularyStore } from '@/store/useVocabularyStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import type { WordWithProgress } from '@/types/learning';
import { TOPIC_LABELS } from '@/types/vocabulary';

export default function WordDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const storeWord = useVocabularyStore((state) =>
    state.words.find((item) => item.id === id) ?? null,
  );

  const [fallbackWord, setFallbackWord] = useState<WordWithProgress | null>(null);
  const [resolvedId, setResolvedId] = useState<string | null>(null);

  const word = storeWord ?? (fallbackWord?.id === id ? fallbackWord : null);
  const loadingFallback = !storeWord && Boolean(id) && resolvedId !== id;

  useEffect(() => {
    if (!id) {
      return;
    }

    let active = true;

    if (!storeWord) {
      getServices()
        .then(({ wordRepo }) => wordRepo.getWordById(id))
        .then((loaded) => {
          if (active) {
            setFallbackWord(loaded);
            setResolvedId(id);
          }
        })
        .catch(() => {
          if (active) {
            setResolvedId(id);
          }
        });
    }

    void recordWordViewed(id);

    return () => {
      active = false;
    };
  }, [id, storeWord]);

  if (!word && loadingFallback) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="small" color={colors.textPrimary} />
      </View>
    );
  }

  if (!word) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyTitle}>Word not found</Text>
        <Text style={styles.emptyBody}>This vocabulary entry could not be located.</Text>
      </View>
    );
  }

  const handleToggleLearned = async () => {
    const updated = await toggleWordLearned(word.id);
    if (updated && !storeWord) {
      setFallbackWord((prev) => (prev ? { ...prev, ...updated } : prev));
    }
  };

  const handleToggleFavorite = async () => {
    const updated = await toggleWordFavorite(word.id);
    if (updated && !storeWord) {
      setFallbackWord((prev) => (prev ? { ...prev, ...updated } : prev));
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.mainCard}>
        <View style={styles.metaRow}>
          <Text style={styles.topicLabel}>{TOPIC_LABELS[word.topic].en.toUpperCase()}</Text>
          <Text style={styles.posBadge}>{word.partOfSpeech}</Text>
        </View>

        <Text style={styles.word}>{word.word}</Text>
        <Text style={styles.phonetic}>{word.phonetic}</Text>

        <View style={styles.audioRow}>
          <AudioButton text={word.word} label="Listen" />
          <AudioButton text={word.word} slow label="Slow" />
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>VIETNAMESE DEFINITION</Text>
          <Text style={styles.meaning}>{word.meaningVi}</Text>
        </View>

        <View style={styles.exampleCard}>
          <View style={styles.exampleHeader}>
            <Text style={styles.sectionLabel}>EXAMPLE SENTENCE</Text>
            <AudioButton text={word.exampleEn} compact />
          </View>
          <Text style={styles.exampleEn}>{word.exampleEn}</Text>
          <Text style={styles.exampleVi}>{word.exampleVi}</Text>
        </View>

        <View style={styles.statsRow}>
          <Text style={styles.statText}>Level: {word.level}</Text>
          <Text style={styles.statText}>Viewed {word.reviewCount}x</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => {
            void handleToggleLearned();
          }}
          style={({ pressed }) => [
            styles.primaryButton,
            word.isLearned && styles.learnedButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={word.isLearned ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={20}
            color={word.isLearned ? colors.learned : colors.surface}
          />
          <Text style={[styles.primaryText, word.isLearned && styles.learnedText]}>
            {word.isLearned ? 'Marked as Learned' : 'Mark as Learned'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void handleToggleFavorite();
          }}
          style={({ pressed }) => [
            styles.secondaryButton,
            word.isFavorite && styles.favoriteButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={word.isFavorite ? 'star' : 'star-outline'}
            size={20}
            color={word.isFavorite ? colors.favorite : colors.textPrimary}
          />
          <Text style={[styles.secondaryText, word.isFavorite && styles.favoriteText]}>
            {word.isFavorite ? 'Saved to Favorites' : 'Save to Favorites'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  emptyBody: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  mainCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topicLabel: {
    ...typography.label,
    color: colors.textTertiary,
  },
  posBadge: {
    ...typography.caption,
    fontStyle: 'italic',
    color: colors.textSecondary,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  word: {
    ...typography.display,
    fontSize: 38,
    color: colors.textPrimary,
  },
  phonetic: {
    ...typography.title,
    fontWeight: '400',
    fontSize: 18,
    color: colors.textSecondary,
  },
  audioRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  section: {
    gap: spacing.xs + 2,
  },
  sectionLabel: {
    ...typography.label,
    fontSize: 11,
    color: colors.textTertiary,
  },
  meaning: {
    ...typography.title,
    color: colors.textPrimary,
  },
  exampleCard: {
    backgroundColor: colors.background,
    borderRadius: radius.md,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  exampleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  statText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  actions: {
    gap: spacing.sm + 2,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  learnedButton: {
    backgroundColor: colors.learnedSoft,
    borderWidth: 1,
    borderColor: colors.learned,
  },
  primaryText: {
    ...typography.bodyStrong,
    color: colors.surface,
  },
  learnedText: {
    color: colors.learned,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  favoriteButton: {
    backgroundColor: colors.favoriteSoft,
    borderColor: colors.favorite,
  },
  secondaryText: {
    ...typography.bodyStrong,
    color: colors.textPrimary,
  },
  favoriteText: {
    color: colors.favorite,
  },
  pressed: {
    opacity: 0.72,
  },
});
