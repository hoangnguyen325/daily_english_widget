import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { bootstrapApp } from '@/store/learningActions';
import { colors, radius, spacing, typography } from '@/theme/tokens';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    bootstrapApp()
      .then(() => {
        if (active) {
          setBootError(null);
          setReady(true);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setBootError(
            error instanceof Error ? error.message : 'Unable to initialize vocabulary database.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (bootError) {
    return (
      <View style={styles.centered}>
        <StatusBar style="dark" />
        <Text style={styles.errorTitle}>Could not start Daily English</Text>
        <Text style={styles.errorMessage}>{bootError}</Text>
        <Pressable
          onPress={() => {
            setBootError(null);
            setAttempt((count) => count + 1);
          }}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.centered}>
        <StatusBar style="dark" />
        <ActivityIndicator size="small" color={colors.textPrimary} />
        <Text style={styles.loadingLabel}>Preparing your daily words...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="word/[id]"
          options={{
            headerShown: true,
            title: 'Word Detail',
            headerTintColor: colors.textPrimary,
            headerStyle: { backgroundColor: colors.background },
            headerShadowVisible: false,
            headerBackTitle: 'Back',
          }}
        />
      </Stack>
    </>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  loadingLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  errorTitle: {
    ...typography.title,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  errorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  retryText: {
    ...typography.bodyStrong,
    color: colors.surface,
  },
  pressed: {
    opacity: 0.72,
  },
});
