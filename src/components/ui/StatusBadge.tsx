import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS } from '../../theme/tokens';

export type BadgeTone = 'green' | 'yellow' | 'red' | 'blue' | 'gray';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function StatusBadge({ label, tone = 'gray', icon, style }: StatusBadgeProps) {
  return (
    <View style={[styles.badge, styles[tone], style]}>
      {icon}
      <Text style={[styles.text, styles[`${tone}Text`]]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  green: { backgroundColor: COLORS.greenBg },
  yellow: { backgroundColor: COLORS.amberBg },
  red: { backgroundColor: COLORS.redBg },
  blue: { backgroundColor: COLORS.blueBg },
  gray: { backgroundColor: COLORS.surfaceGray },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
  greenText: { color: COLORS.greenDark },
  yellowText: { color: COLORS.amberText },
  redText: { color: COLORS.red },
  blueText: { color: COLORS.blueDark },
  grayText: { color: COLORS.textMuted },
});
