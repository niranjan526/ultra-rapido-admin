import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS } from '../../theme/tokens';

export type ButtonVariant = 'primary' | 'dark' | 'outline' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        styles[variant],
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'dark' ? COLORS.white : COLORS.inkDark}
        />
      ) : (
        icon
      )}
      <Text style={[styles.label, styles[`${variant}Text`], styles[`${size}Text`]]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sm: {
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 8,
  },
  md: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  lg: {
    height: 48,
    paddingHorizontal: 16,
    width: '100%',
  },
  primary: {
    backgroundColor: COLORS.brandYellow,
  },
  dark: {
    backgroundColor: COLORS.inkDark,
  },
  outline: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  danger: {
    backgroundColor: COLORS.redBg,
    borderColor: COLORS.redBorder,
  },
  success: {
    backgroundColor: COLORS.greenBg,
    borderColor: COLORS.greenBorder,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontWeight: '600',
  },
  smText: {
    fontSize: 12,
  },
  mdText: {
    fontSize: 13,
  },
  lgText: {
    fontSize: 15,
  },
  primaryText: {
    color: COLORS.inkDark,
  },
  darkText: {
    color: COLORS.white,
  },
  outlineText: {
    color: COLORS.inkDark,
  },
  dangerText: {
    color: COLORS.red,
  },
  successText: {
    color: COLORS.greenDark,
  },
});
