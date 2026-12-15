import React, { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS } from '../../theme/tokens';

interface AppInputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  isPassword?: boolean;
  editable?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  maxLength?: number;
  containerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function AppInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  isPassword = false,
  editable = true,
  keyboardType = 'default',
  autoCapitalize = 'none',
  maxLength,
  containerStyle,
  accessibilityLabel,
}: AppInputProps) {
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={[styles.group, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSubtle}
          secureTextEntry={isPassword && hidden}
          editable={editable}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          accessibilityLabel={accessibilityLabel ?? label ?? placeholder}
          style={[
            styles.input,
            isPassword ? styles.inputWithIcon : null,
            error ? styles.inputError : null,
            !editable ? styles.inputDisabled : null,
          ]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            style={styles.eyeButton}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={18}
              color={COLORS.textSubtle}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 5,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textWarm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 13,
    fontSize: 14,
    color: COLORS.inkDark,
  },
  inputWithIcon: {
    paddingRight: 44,
  },
  inputError: {
    borderColor: COLORS.red,
    backgroundColor: '#FFFAFA',
  },
  inputDisabled: {
    opacity: 0.65,
  },
  eyeButton: {
    position: 'absolute',
    right: 10,
    padding: 6,
    borderRadius: 8,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.red,
    fontWeight: '500',
  },
});
