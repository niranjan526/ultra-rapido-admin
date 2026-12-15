import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/tokens';
import type { PortalRole } from '../../types/auth';
import { validateIdentifier } from '../../utils/authValidation';

const LOGO = require('../../../assets/ultra-logo.png');

export default function LoginScreen() {
  const { login, loginWithCredentials } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ signupSuccess?: string }>();

  const [role, setRole] = useState<PortalRole>('ADMIN');
  const [identifier, setIdentifier] = useState('kiran.admin@ultrarapido.in');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    typeof params.signupSuccess === 'string' ? params.signupSuccess : null
  );

  const handleRoleSelect = (nextRole: PortalRole) => {
    setRole(nextRole);
    setErrorMessage(null);
    setIdentifier(
      nextRole === 'SUPER_ADMIN'
        ? 'superadmin@ultrarapido.in'
        : 'kiran.admin@ultrarapido.in'
    );
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const idError = validateIdentifier(identifier);
    const pwdError = !password
      ? 'Password is required.'
      : password.length < 6
      ? 'Password must be at least 6 characters.'
      : null;

    if (idError || pwdError) {
      setFieldErrors({
        identifier: idError ?? undefined,
        password: pwdError ?? undefined,
      });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const result = await loginWithCredentials({
        identifier,
        password,
        preferredRole: role,
      });

      if (!result.ok || !result.data) {
        setErrorMessage(result.message);
        return;
      }

      setSuccessMessage(result.message);
      router.replace('/');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemo = async (demoRole: PortalRole) => {
    const demoEmail =
      demoRole === 'SUPER_ADMIN'
        ? 'superadmin@ultrarapido.in'
        : 'ops.bangalore@ultrarapido.in';
    await login(demoRole, demoEmail);
    router.replace('/');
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
          <Text style={styles.brandSub}>Command &amp; Governance Portal</Text>
        </View>

        <Text style={styles.title}>Sign in to Portal</Text>
        <Text style={styles.subtitle}>
          Sign in with your email or mobile number to manage live rides, Captain KYC, and Ultra
          Passes.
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
          <Pressable
            onPress={() => handleRoleSelect('ADMIN')}
            accessibilityRole="button"
            style={[styles.roleTab, role === 'ADMIN' ? styles.roleTabActive : null]}
          >
            <Ionicons
              name="person-outline"
              size={15}
              color={role === 'ADMIN' ? COLORS.inkDark : COLORS.textMuted}
            />
            <Text style={[styles.roleTabText, role === 'ADMIN' ? styles.roleTabTextActive : null]}>
              Admin (City Ops)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => handleRoleSelect('SUPER_ADMIN')}
            accessibilityRole="button"
            style={[styles.roleTab, role === 'SUPER_ADMIN' ? styles.roleTabActive : null]}
          >
            <Ionicons
              name="shield-checkmark-outline"
              size={15}
              color={role === 'SUPER_ADMIN' ? COLORS.inkDark : COLORS.textMuted}
            />
            <Text
              style={[
                styles.roleTabText,
                role === 'SUPER_ADMIN' ? styles.roleTabTextActive : null,
              ]}
            >
              Super Admin
            </Text>
          </Pressable>
        </View>

        <View style={styles.formStack}>
          <AppInput
            label="Work Email or Mobile Number"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="name@ultrarapido.in or 9848000002"
            error={fieldErrors.identifier}
          />

          <AppInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            isPassword
            error={fieldErrors.password}
          />

          <View style={styles.linksRow}>
            <Text style={styles.hintText}>Default: Password@123</Text>
            <Link href="/forgot-password" asChild>
              <Pressable accessibilityRole="link">
                <Text style={styles.linkText}>Forgot password?</Text>
              </Pressable>
            </Link>
          </View>

          <AppButton
            label={
              submitting
                ? 'Verifying...'
                : `Enter ${role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'} Console`
            }
            onPress={handleSubmit}
            loading={submitting}
            size="lg"
            icon={<Ionicons name="lock-closed-outline" size={16} color={COLORS.inkDark} />}
          />
        </View>

        <View style={styles.demoBox}>
          <Text style={styles.demoLabel}>Instant Demo Access</Text>
          <View style={styles.demoRow}>
            <AppButton
              label="Demo City Admin"
              variant="outline"
              size="sm"
              style={styles.flex1}
              onPress={() => quickDemo('ADMIN')}
            />
            <AppButton
              label="Demo Super Admin"
              variant="dark"
              size="sm"
              style={styles.flex1}
              onPress={() => quickDemo('SUPER_ADMIN')}
            />
          </View>
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>New to Ultra Rapido? </Text>
          <Link href="/signup" asChild>
            <Pressable accessibilityRole="link">
              <Text style={styles.linkText}>Create an account</Text>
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
    flexGrow: 1,
    justifyContent: 'center',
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
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COLORS.brandYellow,
    marginBottom: 4,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.inkDark,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 19,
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
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  roleTabActive: {
    backgroundColor: COLORS.brandYellow,
  },
  roleTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  roleTabTextActive: {
    color: '#241A00',
  },
  formStack: {
    gap: 12,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hintText: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brandGoldDark,
  },
  demoBox: {
    marginTop: 6,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    gap: 8,
  },
  demoLabel: {
    fontSize: 12,
    color: COLORS.textSubtle,
    fontWeight: '600',
  },
  demoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flex1: {
    flex: 1,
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
});
