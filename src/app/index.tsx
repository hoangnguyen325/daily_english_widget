import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing, typography } from '@/theme/tokens';

/**
 * App shell entry screen.
 * Phase 5 replaces this route with the tab navigator (Today / Vocabulary / Progress / Settings).
 */
export default function IndexScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.label}>B1 · 5 WORDS A DAY</Text>
        <Text style={styles.title}>Daily English</Text>
        <Text style={styles.body}>Learn vocabulary from your home screen.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  label: {
    ...typography.label,
    color: colors.textTertiary,
  },
  title: {
    ...typography.display,
    color: colors.textPrimary,
  },
  body: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
