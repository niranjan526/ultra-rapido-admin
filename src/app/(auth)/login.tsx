import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthScreenShell } from '../../components/auth/AuthScreenShell';
import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/tokens';
import type { PortalRole } from '../../types/auth';
import { validateIdentifier } from '../../utils/authValidation';

export default function LoginScreen() {
  const { loginWithCredentials } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ signupSuccess?: string; role?: string }>();

  const [selectedRole, setSelectedRole] = useState<PortalRole | null>(null);
  const role: PortalRole =
    selectedRole ?? (params.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    typeof params.signupSuccess === 'string' ? params.signupSuccess : null
  );

  const handleRoleSelect = (nextRole: PortalRole) => {
    setSelectedRole(nextRole);
    setErrorMessage(null);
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

  const signupHref = role === 'SUPER_ADMIN' ? '/super-admin-signup' : '/signup';

  return (
    <AuthScreenShell
      brandSubtitle="Command & Governance Portal"
      title="Sign in to Portal"
      description="Sign in with your email or mobile number to manage live rides, Captain KYC, and Ultra Passes."
      errorMessage={errorMessage}
      successMessage={successMessage}
      headerExtra={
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
      }
      footer={
        <View style={styles.footerRow}>
          <Text style={styles.footerText}>New administrator? </Text>
          <Link href={signupHref} asChild>
            <Pressable accessibilityRole="link" style={styles.linkTouch}>
              <Text style={styles.linkText}>Create an account</Text>
            </Pressable>
          </Link>
        </View>
      }
    >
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
        <Link href="/forgot-password" asChild>
          <Pressable accessibilityRole="link" style={styles.linkTouch}>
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
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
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
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 6,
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
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  linkTouch: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brandGoldDark,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
});
