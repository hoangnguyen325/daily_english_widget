import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

interface ProgressBarProps {
  value: number;
  tone?: 'accent' | 'learned';
  height?: number;
}

export function ProgressBar({ value, tone = 'accent', height = 6 }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const fillColor = tone === 'learned' ? colors.learned : colors.accent;

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            backgroundColor: fillColor,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
