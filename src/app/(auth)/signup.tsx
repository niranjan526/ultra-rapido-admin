import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/tokens';
import type { AccountRole } from '../../types/auth';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateMobile,
  validateName,
} from '../../utils/authValidation';

const LOGO = require('../../../assets/ultra-logo.png');

interface SignupErrors {
  name?: string;
  email?: string;
  phone?: string;
  zone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function SignupScreen() {
  const { signup } = useAuth();
  const router = useRouter();

  const [accountRole, setAccountRole] = useState<AccountRole>('ADMIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState('Hyderabad');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const nextErrors: SignupErrors = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const phoneErr = validateMobile(phone);
    if (nameErr) nextErrors.name = nameErr;
    if (emailErr) nextErrors.email = emailErr;
    if (phoneErr) nextErrors.phone = phoneErr;
    if (accountRole !== 'CUSTOMER' && !zone.trim()) {
      nextErrors.zone = 'City / Zone is required for portal staff.';
    }
    if (!strength.isValid) {
      nextErrors.password = 'Password must satisfy all security requirements below.';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!acceptedTerms) {
      nextErrors.terms = 'You must accept the Terms & Conditions to register.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const result = await signup({
        name,
        email,
        phone,
        password,
        accountRole,
        zone: accountRole === 'SUPER_ADMIN' ? 'All Cities' : zone,
        acceptedTerms,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setSuccessMessage(result.message);
      setTimeout(() => {
        router.replace({
          pathname: '/login',
          params: { signupSuccess: result.message },
        });
      }, 700);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <AppCard style={styles.card}>
        <View style={styles.brand}>
          <Image source={LOGO} style={styles.logo} resizeMode="cover" />
          <Text style={styles.brandName}>Ultra Rapido</Text>
          <Text style={styles.brandSub}>Portal &amp; Account Registration</Text>
        </View>

        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>
          Register as a City Admin, Super Admin, or Customer account.
        </Text>

        {errorMessage ? (
          <View style={[styles.alert, styles.alertError]}>
            <Ionicons name="alert-circle" size={16} color={COLORS.redDark} />
            <Text style={[styles.alertText, { color: COLORS.redDark }]}>{errorMessage}</Text>
          </View>
        ) : null}

        {successMessage ? (
          <View style={[styles.alert, styles.alertSuccess]}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.greenDark} />
            <Text style={[styles.alertText, { color: COLORS.greenDark }]}>{successMessage}</Text>
          </View>
        ) : null}

        <View style={styles.roleSwitcher}>
          {(
            [
              { role: 'ADMIN', label: 'Admin', icon: 'person-outline' },
              { role: 'SUPER_ADMIN', label: 'Super Admin', icon: 'shield-checkmark-outline' },
              { role: 'CUSTOMER', label: 'Customer', icon: 'people-outline' },
            ] as const
          ).map((item) => {
            const active = accountRole === item.role;
            return (
              <Pressable
                key={item.role}
                onPress={() => setAccountRole(item.role)}
                accessibilityRole="button"
                style={[styles.roleTab, active ? styles.roleTabActive : null]}
              >
                <Ionicons
                  name={item.icon}
                  size={13}
                  color={active ? COLORS.inkDark : COLORS.textMuted}
                />
                <Text style={[styles.roleTabText, active ? styles.roleTabTextActive : null]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.formStack}>
          <AppInput
            label="Full Name"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Kavya Nair"
            autoCapitalize="words"
            error={errors.name}
          />

          <AppInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="kavya@ultrarapido.in"
            keyboardType="email-address"
            error={errors.email}
          />

          <AppInput
            label="Mobile Number"
            value={phone}
            onChangeText={setPhone}
            placeholder="9876543210"
            keyboardType="phone-pad"
            error={errors.phone}
          />

          <AppInput
            label="City / Zone"
            value={accountRole === 'SUPER_ADMIN' ? 'All Cities' : zone}
            onChangeText={setZone}
            placeholder="Hyderabad"
            editable={accountRole !== 'SUPER_ADMIN'}
            autoCapitalize="words"
            error={errors.zone}
          />

          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Create a strong password"
            isPassword
            error={errors.password}
          />

          <View style={styles.rulesBox}>
            {[
              { ok: strength.minLength, text: '8+ characters' },
              { ok: strength.hasUpper, text: 'Uppercase letter' },
              { ok: strength.hasLower, text: 'Lowercase letter' },
              { ok: strength.hasNumber, text: 'Number (0–9)' },
              { ok: strength.hasSpecial, text: 'Special character' },
            ].map((rule) => (
              <Text key={rule.text} style={[styles.ruleText, rule.ok ? styles.ruleMet : null]}>
                {rule.ok ? '✓' : '•'} {rule.text}
              </Text>
            ))}
          </View>

          <AppInput
            label="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter your password"
            isPassword
            error={errors.confirmPassword}
          />

          <View>
            <Pressable
              onPress={() => setAcceptedTerms((prev) => !prev)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedTerms }}
              style={styles.termsRow}
            >
              <View style={[styles.checkbox, acceptedTerms ? styles.checkboxChecked : null]}>
                {acceptedTerms ? (
                  <Ionicons name="checkmark" size={13} color={COLORS.white} />
                ) : null}
              </View>
              <Text style={styles.termsText}>
                I accept the Ultra Rapido Operations Terms of Service, Privacy Policy, and
                Role-Based Security Guidelines.
              </Text>
            </Pressable>
            {errors.terms ? <Text style={styles.errorText}>{errors.terms}</Text> : null}
          </View>

          <AppButton
            label={submitting ? 'Creating Account...' : 'Create Account'}
            onPress={handleSubmit}
            loading={submitting}
            size="lg"
            icon={<Ionicons name="person-add-outline" size={16} color={COLORS.inkDark} />}
          />
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Link href="/login" asChild>
            <Pressable accessibilityRole="link">
              <Text style={styles.linkText}>Sign in</Text>
            </Pressable>
          </Link>
        </View>
      </AppCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    padding: 20,
    borderRadius: 18,
  },
  brand: {
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
    marginBottom: 4,
  },
  brandName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.inkDark,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  alertError: {
    backgroundColor: COLORS.redBg,
    borderColor: COLORS.redBorder,
  },
  alertSuccess: {
    backgroundColor: COLORS.greenBg,
    borderColor: COLORS.greenBorder,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  roleSwitcher: {
    flexDirection: 'row',
    backgroundColor: COLORS.border,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  roleTabActive: {
    backgroundColor: COLORS.brandYellow,
  },
  roleTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  roleTabTextActive: {
    color: COLORS.inkDark,
  },
  formStack: {
    gap: 11,
  },
  rulesBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 10,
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
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: COLORS.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    backgroundColor: COLORS.white,
  },
  checkboxChecked: {
    backgroundColor: COLORS.inkDark,
    borderColor: COLORS.inkDark,
  },
  termsText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.red,
    marginTop: 4,
    fontWeight: '500',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brandGoldDark,
  },
});
