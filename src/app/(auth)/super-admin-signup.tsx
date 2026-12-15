import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AuthScreenShell } from '../../components/auth/AuthScreenShell';
import { PasswordRules } from '../../components/auth/PasswordRules';
import { AppButton } from '../../components/ui/AppButton';
import { AppInput } from '../../components/ui/AppInput';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/tokens';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateMobile,
  validateName,
} from '../../utils/authValidation';

interface SuperSignupErrors {
  name?: string;
  email?: string;
  phone?: string;
  inviteCode?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function SuperAdminSignupScreen() {
  const { signupSuperAdmin } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<SuperSignupErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const nextErrors: SuperSignupErrors = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const phoneErr = validateMobile(phone);
    if (nameErr) nextErrors.name = nameErr;
    if (emailErr) nextErrors.email = emailErr;
    if (phoneErr) nextErrors.phone = phoneErr;
    if (!inviteCode.trim()) {
      nextErrors.inviteCode = 'Authorized Super Admin invitation code is required.';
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
      const result = await signupSuperAdmin({
        name,
        email,
        phone,
        password,
        inviteCode,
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
          params: { signupSuccess: result.message, role: 'SUPER_ADMIN' },
        });
      }, 700);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      brandSubtitle="Authorized Super Admin Provisioning"
      title="Super Admin Signup"
      description="Super Admin onboarding requires an authorized backend invitation code and governance approval."
      roleBadge={{
        label: 'SUPER ADMIN (INVITATION REQUIRED)',
        icon: 'shield-checkmark-outline',
        tone: 'yellow',
      }}
      infoMessage="Privileged access cannot be self-assigned. Enter the invitation code issued by an authorized Super Admin."
      errorMessage={errorMessage}
      successMessage={successMessage}
      footer={
        <Link href={{ pathname: '/login', params: { role: 'SUPER_ADMIN' } }} asChild>
          <Pressable accessibilityRole="link" style={styles.backLink}>
            <Ionicons name="arrow-back" size={14} color={COLORS.brandGoldDark} />
            <Text style={styles.linkText}>Back to Login</Text>
          </Pressable>
        </Link>
      }
    >
      <AppInput
        label="Full Name"
        value={name}
        onChangeText={setName}
        placeholder="e.g. Arjun Malhotra"
        autoCapitalize="words"
        error={errors.name}
      />

      <AppInput
        label="Work Email"
        value={email}
        onChangeText={setEmail}
        placeholder="name@ultrarapido.in"
        keyboardType="email-address"
        error={errors.email}
      />

      <AppInput
        label="Mobile Number"
        value={phone}
        onChangeText={setPhone}
        placeholder="9848000001"
        keyboardType="phone-pad"
        error={errors.phone}
      />

      <AppInput
        label="Authorization / Invitation Code"
        value={inviteCode}
        onChangeText={setInviteCode}
        placeholder="Enter authorized invite token"
        autoCapitalize="characters"
        error={errors.inviteCode}
      />

      <AppInput
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Create a strong password"
        isPassword
        error={errors.password}
      />

      <PasswordRules strength={strength} />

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
            {acceptedTerms ? <Ionicons name="checkmark" size={13} color={COLORS.white} /> : null}
          </View>
          <Text style={styles.termsText}>
            I accept the Ultra Rapido Super Admin Governance Terms, Audit Policy, and Security
            Guidelines.
          </Text>
        </Pressable>
        {errors.terms ? <Text style={styles.errorText}>{errors.terms}</Text> : null}
      </View>

      <AppButton
        label={submitting ? 'Verifying Authorization...' : 'Verify & Register Super Admin'}
        onPress={handleSubmit}
        loading={submitting}
        size="lg"
        icon={<Ionicons name="shield-checkmark-outline" size={16} color={COLORS.inkDark} />}
      />
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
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
    lineHeight: 17,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.red,
    marginTop: 4,
    fontWeight: '500',
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brandGoldDark,
  },
});
