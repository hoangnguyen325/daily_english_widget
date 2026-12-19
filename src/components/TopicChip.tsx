import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme/tokens';

interface TopicChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

export function TopicChip({ label, active, onPress }: TopicChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active ? styles.chipActive : styles.chipInactive,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm - 1,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipInactive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  pressed: {
    opacity: 0.72,
  },
  label: {
    ...typography.caption,
    fontWeight: '600',
  },
  labelActive: {
    color: colors.surface,
  },
  labelInactive: {
    color: colors.textSecondary,
  },
});
