import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TopicChip } from '@/components/TopicChip';
import {
  WidgetPreviewCard,
  type WidgetPreviewSize,
} from '@/components/WidgetPreviewCard';
import { speakText } from '@/services/speechService';
import { appIdentifiers } from '@/shared/appIdentifiers';
import { getWidgetSyncStatus, syncWidgetSnapshot } from '@/shared/widgetSyncService';
import { useDailySetStore } from '@/store/useDailySetStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';
import {
  ALLOWED_ROTATION_HOURS,
  ALLOWED_SPEECH_ACCENTS,
  ALLOWED_SPEECH_RATES,
} from '@/types/learning';

const PREVIEW_SIZES: { key: WidgetPreviewSize; label: string }[] = [
  { key: 'small', label: 'Small' },
  { key: 'medium', label: 'Medium' },
  { key: 'large', label: 'Large' },
];

export default function SettingsScreen() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettings = useSettingsStore((state) => state.updateSettings);
  const dailySet = useDailySetStore((state) => state.dailySet);
  const progress = useDailySetStore((state) => state.progress);

  const [previewSize, setPreviewSize] = useState<WidgetPreviewSize>('medium');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const status = getWidgetSyncStatus();
  const sampleWord = dailySet?.words[0]?.word ?? 'achieve';

  const handleSyncNow = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const result = await syncWidgetSnapshot({ date: dailySet?.date });
      setSyncMessage(
        result.syncedToNative
          ? `Synced (${result.byteLength} bytes) to Home Screen widget.`
          : `Snapshot prepared (${result.byteLength} bytes). Native App Group bridge activates in iOS dev/production builds.`,
      );
    } catch (error: unknown) {
      setSyncMessage(error instanceof Error ? error.message : 'Sync failed.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Widget & Settings</Text>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Widget Preview</Text>
            <Text style={styles.caption}>Live data</Text>
          </View>

          <View style={styles.chipRow}>
            {PREVIEW_SIZES.map((item) => (
              <TopicChip
                key={item.key}
                label={item.label}
                active={previewSize === item.key}
                onPress={() => setPreviewSize(item.key)}
              />
            ))}
          </View>

          <View style={styles.previewFrame}>
            <WidgetPreviewCard
              size={previewSize}
              words={dailySet?.words ?? []}
              learnedCount={progress?.learnedWords ?? 0}
              totalCount={progress?.totalWords ?? 500}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rotation Schedule</Text>
          <Text style={styles.bodySmall}>
            WidgetKit pre-schedules your daily words offline inside iOS update limits.
          </Text>
          <View style={styles.chipRow}>
            {ALLOWED_ROTATION_HOURS.map((hours) => (
              <TopicChip
                key={hours}
                label={`${hours}h`}
                active={settings.widgetRotationHours === hours}
                onPress={() => {
                  void updateSettings({ widgetRotationHours: hours });
                }}
              />
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>App Group Sync</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Group ID</Text>
            <Text style={styles.infoValue}>{appIdentifiers.appGroup}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Last synced</Text>
            <Text style={styles.infoValue}>
              {status.lastSyncedAt
                ? new Date(status.lastSyncedAt).toLocaleTimeString()
                : 'Not yet'}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void handleSyncNow();
            }}
            disabled={isSyncing}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Ionicons name="sync-outline" size={16} color={colors.surface} />
            <Text style={styles.primaryButtonText}>
              {isSyncing ? 'Syncing...' : 'Sync Widget Now'}
            </Text>
          </Pressable>

          {syncMessage ? <Text style={styles.syncMessage}>{syncMessage}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pronunciation</Text>

          <Text style={styles.subLabel}>Accent</Text>
          <View style={styles.chipRow}>
            {ALLOWED_SPEECH_ACCENTS.map((accent) => (
              <TopicChip
                key={accent}
                label={accent === 'en-US' ? 'US (en-US)' : 'UK (en-GB)'}
                active={settings.speechAccent === accent}
                onPress={() => {
                  void updateSettings({ speechAccent: accent });
                }}
              />
            ))}
          </View>

          <Text style={styles.subLabel}>Default speed</Text>
          <View style={styles.chipRow}>
            {ALLOWED_SPEECH_RATES.map((rate) => (
              <TopicChip
                key={rate}
                label={rate === 1.0 ? 'Normal (1.0x)' : 'Slow (0.75x)'}
                active={settings.speechRate === rate}
                onPress={() => {
                  void updateSettings({ speechRate: rate });
                }}
              />
            ))}
          </View>

          <Pressable
            onPress={() => {
              void speakText(sampleWord, {
                accent: settings.speechAccent,
                rate: settings.speechRate,
              });
            }}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Ionicons name="volume-medium-outline" size={16} color={colors.textPrimary} />
            <Text style={styles.secondaryButtonText}>Test Voice (“{sampleWord}”)</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add to iPhone Home Screen</Text>
          <Text style={styles.stepText}>1. Long-press an empty area on your Home Screen.</Text>
          <Text style={styles.stepText}>2. Tap Edit (+) in the top-left corner and choose Add Widget.</Text>
          <Text style={styles.stepText}>3. Search “Daily English” and pick Small, Medium, or Large.</Text>
        </View>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.title,
    fontSize: 18,
    color: colors.textPrimary,
  },
  caption: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  bodySmall: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textSecondary,
  },
  subLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  previewFrame: {
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  infoValue: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  primaryButtonText: {
    ...typography.bodyStrong,
    fontSize: 15,
    color: colors.surface,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    ...typography.bodyStrong,
    fontSize: 14,
    color: colors.textPrimary,
  },
  syncMessage: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  stepText: {
    ...typography.caption,
    fontSize: 14,
    color: colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
