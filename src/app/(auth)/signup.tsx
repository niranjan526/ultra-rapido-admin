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

interface SignupErrors {
  name?: string;
  email?: string;
  phone?: string;
  zone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export default function CityAdminSignupScreen() {
  const { signupCityAdmin } = useAuth();
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState('');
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
    if (!zone.trim()) {
      nextErrors.zone = 'Assigned City / Zone is required for City Admin registration.';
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
      const result = await signupCityAdmin({
        name,
        email,
        phone,
        password,
        zone,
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
          params: { signupSuccess: result.message, role: 'ADMIN' },
        });
      }, 700);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      brandSubtitle="City Operations Admin Registration"
      title="City Admin Signup"
      description="Register a City Operations administrator account for live rides, Captain KYC, and support."
      roleBadge={{
        label: 'CITY ADMIN (OPERATIONS)',
        icon: 'person-outline',
        tone: 'blue',
      }}
      errorMessage={errorMessage}
      successMessage={successMessage}
      footer={
        <Link href={{ pathname: '/login', params: { role: 'ADMIN' } }} asChild>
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
        placeholder="e.g. Kavya Nair"
        autoCapitalize="words"
        error={errors.name}
      />

      <AppInput
        label="Work Email"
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
        label="City / Operations Zone"
        value={zone}
        onChangeText={setZone}
        placeholder="e.g. Hyderabad"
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
            I accept the Ultra Rapido Operations Terms of Service, Privacy Policy, and Role-Based
            Security Guidelines.
          </Text>
        </Pressable>
        {errors.terms ? <Text style={styles.errorText}>{errors.terms}</Text> : null}
      </View>

      <AppButton
        label={submitting ? 'Creating City Admin...' : 'Register City Admin'}
        onPress={handleSubmit}
        loading={submitting}
        size="lg"
        icon={<Ionicons name="person-add-outline" size={16} color={COLORS.inkDark} />}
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
