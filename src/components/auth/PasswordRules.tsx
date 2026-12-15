import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../../theme/tokens';
import type { PasswordRuleResult } from '../../utils/authValidation';

export function PasswordRules({ strength }: { strength: PasswordRuleResult }) {
  const rules = [
    { ok: strength.minLength, text: '8+ characters' },
    { ok: strength.hasUpper, text: 'Uppercase letter' },
    { ok: strength.hasLower, text: 'Lowercase letter' },
    { ok: strength.hasNumber, text: 'Number (0–9)' },
    { ok: strength.hasSpecial, text: 'Special character' },
  ];

  return (
    <View style={styles.rulesBox}>
      {rules.map((rule) => (
        <Text key={rule.text} style={[styles.ruleText, rule.ok ? styles.ruleMet : null]}>
          {rule.ok ? '✓' : '•'} {rule.text}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rulesBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    padding: 9,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  ruleText: {
    width: '48%',
    fontSize: 11,
    color: COLORS.textSubtle,
  },
  ruleMet: {
    color: COLORS.greenDark,
    fontWeight: '700',
  },
});
