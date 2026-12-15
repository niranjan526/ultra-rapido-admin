import { useEffect, useState } from 'react';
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
  validateIdentifier,
  validateOtp,
} from '../../utils/authValidation';

type ResetStep = 'REQUEST' | 'VERIFY_OTP' | 'NEW_PASSWORD' | 'DONE';

export default function ForgotPasswordScreen() {
  const { requestPasswordResetOtp, verifyResetOtp, resetPassword } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<ResetStep>('REQUEST');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(newPassword);

  const handleRequestOtp = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const err = validateIdentifier(identifier);
    if (err) {
      setErrorMessage(err);
      return;
    }

    setSubmitting(true);
    try {
      const res = await requestPasswordResetOtp(identifier);
      if (!res.ok) {
        setErrorMessage(res.message);
        return;
      }
      setStatusMessage(res.message);
      setDevOtpPreview(res.data?.devOtpPreview ?? null);
      setCooldown(30);
      setStep('VERIFY_OTP');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setErrorMessage(null);
    const res = await requestPasswordResetOtp(identifier);
    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }
    setStatusMessage(res.message);
    setDevOtpPreview(res.data?.devOtpPreview ?? null);
    setCooldown(30);
  };

  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    const otpErr = validateOtp(otp);
    if (otpErr) {
      setErrorMessage(otpErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyResetOtp(identifier, otp);
      if (!res.ok) {
        setErrorMessage(res.message);
        return;
      }
      setStatusMessage(res.message);
      setStep('NEW_PASSWORD');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMessage(null);
    setStatusMessage(null);

    if (!strength.isValid) {
      setErrorMessage('New password must meet all security requirements.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await resetPassword({
        identifier,
        otp,
        newPassword,
      });
      if (!res.ok) {
        setErrorMessage(res.message);
        return;
      }
      setStatusMessage(res.message);
      setStep('DONE');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreenShell
      brandSubtitle="Account Recovery & OTP Reset"
      title="Reset Password"
      description="Verify your registered email or mobile number via 6-digit OTP."
      errorMessage={errorMessage}
      successMessage={statusMessage}
      infoMessage={
        step === 'VERIFY_OTP' && devOtpPreview
          ? `Local verification code (no SMS/Email backend connected): ${devOtpPreview}`
          : null
      }
      headerExtra={
        <View style={styles.stepRow}>
          <View style={[styles.stepPill, step === 'REQUEST' ? styles.stepActive : styles.stepDone]}>
            <Text style={styles.stepText}>1. Identify</Text>
          </View>
          <View
            style={[
              styles.stepPill,
              step === 'VERIFY_OTP'
                ? styles.stepActive
                : step === 'NEW_PASSWORD' || step === 'DONE'
                ? styles.stepDone
                : null,
            ]}
          >
            <Text style={styles.stepText}>2. Verify OTP</Text>
          </View>
          <View
            style={[
              styles.stepPill,
              step === 'NEW_PASSWORD' ? styles.stepActive : step === 'DONE' ? styles.stepDone : null,
            ]}
          >
            <Text style={styles.stepText}>3. Password</Text>
          </View>
        </View>
      }
      footer={
        <Link href="/login" asChild>
          <Pressable accessibilityRole="link" style={styles.backLink}>
            <Ionicons name="arrow-back" size={14} color={COLORS.brandGoldDark} />
            <Text style={styles.linkText}>Back to Sign In</Text>
          </Pressable>
        </Link>
      }
    >
      {step === 'REQUEST' ? (
        <>
          <AppInput
            label="Registered Email or Mobile Number"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="kiran.admin@ultrarapido.in or 9848000002"
          />
          <AppButton
            label={submitting ? 'Sending OTP...' : 'Send Verification OTP'}
            onPress={handleRequestOtp}
            loading={submitting}
            size="lg"
            icon={<Ionicons name="key-outline" size={16} color={COLORS.inkDark} />}
          />
        </>
      ) : null}

      {step === 'VERIFY_OTP' ? (
        <>
          <AppInput
            label="6-Digit Verification OTP"
            value={otp}
            onChangeText={(val) => setOtp(val.replace(/\D/g, '').slice(0, 6))}
            placeholder="Enter 6-digit OTP"
            keyboardType="number-pad"
            maxLength={6}
          />
          <View style={styles.inlineRow}>
            <AppButton
              label={cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              variant="outline"
              size="sm"
              disabled={cooldown > 0}
              onPress={handleResendOtp}
              style={styles.flex1}
            />
            <AppButton
              label="Change account"
              variant="outline"
              size="sm"
              onPress={() => setStep('REQUEST')}
              style={styles.flex1}
            />
          </View>
          <AppButton
            label={submitting ? 'Verifying OTP...' : 'Verify OTP & Continue'}
            onPress={handleVerifyOtp}
            loading={submitting}
            size="lg"
          />
        </>
      ) : null}

      {step === 'NEW_PASSWORD' ? (
        <>
          <AppInput
            label="New Password"
            value={newPassword}
            onChangeText={setNewPassword}
            placeholder="Create a strong new password"
            isPassword
          />
          <PasswordRules strength={strength} />
          <AppInput
            label="Confirm New Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Re-enter new password"
            isPassword
          />
          <AppButton
            label={submitting ? 'Updating Password...' : 'Update Password'}
            onPress={handleResetPassword}
            loading={submitting}
            size="lg"
          />
        </>
      ) : null}

      {step === 'DONE' ? (
        <AppButton
          label="Return to Sign In"
          onPress={() => router.replace('/login')}
          size="lg"
        />
      ) : null}
    </AuthScreenShell>
  );
}

const styles = StyleSheet.create({
  stepRow: {
    flexDirection: 'row',
    gap: 6,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceGray,
    alignItems: 'center',
  },
  stepActive: {
    backgroundColor: COLORS.brandYellow,
  },
  stepDone: {
    backgroundColor: COLORS.greenBg,
  },
  stepText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.inkDark,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flex1: {
    flex: 1,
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
