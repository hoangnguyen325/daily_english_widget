import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { speakSlow, speakText } from '@/services/speechService';
import { useSettingsStore } from '@/store/useSettingsStore';
import { colors, radius, spacing, typography } from '@/theme/tokens';

interface AudioButtonProps {
  text: string;
  slow?: boolean;
  label?: string;
  compact?: boolean;
  style?: ViewStyle;
}

export function AudioButton({
  text,
  slow = false,
  label,
  compact = false,
  style,
}: AudioButtonProps) {
  const accent = useSettingsStore((state) => state.settings.speechAccent);
  const defaultRate = useSettingsStore((state) => state.settings.speechRate);

  const handlePress = () => {
    if (slow) {
      void speakSlow(text, accent);
    } else {
      void speakText(text, { accent, rate: defaultRate });
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={slow ? `Listen slowly to ${text}` : `Listen to ${text}`}
      style={({ pressed }) => [
        compact ? styles.compactButton : styles.button,
        pressed && styles.pressed,
        style,
      ]}
    >
      <Ionicons
        name={slow ? 'volume-low-outline' : 'volume-medium-outline'}
        size={compact ? 18 : 16}
        color={colors.textPrimary}
      />
      {!compact ? (
        <Text style={styles.label}>{label ?? (slow ? 'Slow' : 'Listen')}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  compactButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  pressed: {
    opacity: 0.65,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
