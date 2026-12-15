import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { useAuth } from '../../context/AuthContext';
import { COLORS } from '../../theme/tokens';
import {
  evaluatePasswordStrength,
  validateIdentifier,
  validateOtp,
} from '../../utils/authValidation';

const LOGO = require('../../../assets/ultra-logo.png');

type ResetStep = 'REQUEST' | 'VERIFY_OTP' | 'NEW_PASSWORD' | 'DONE';

export default function ForgotPasswordScreen() {
  const { requestPasswordResetOtp, verifyResetOtp, resetPassword } = useAuth();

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
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <AppCard style={styles.card}>
        <View style={styles.brand}>
          <Image source={LOGO} style={styles.logo} resizeMode="cover" />
          <Text style={styles.brandName}>Ultra Rapido</Text>
          <Text style={styles.brandSub}>Account Recovery &amp; OTP Reset</Text>
        </View>

        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Verify your registered email or mobile number via 6-digit OTP.
        </Text>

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

        {errorMessage ? (
          <View style={[styles.alert, styles.alertError]}>
            <Ionicons name="alert-circle" size={16} color={COLORS.redDark} />
            <Text style={[styles.alertText, { color: COLORS.redDark }]}>{errorMessage}</Text>
          </View>
        ) : null}

        {statusMessage ? (
          <View style={[styles.alert, styles.alertSuccess]}>
            <Ionicons name="checkmark-circle" size={16} color={COLORS.greenDark} />
            <Text style={[styles.alertText, { color: COLORS.greenDark }]}>{statusMessage}</Text>
          </View>
        ) : null}

        {step === 'VERIFY_OTP' && devOtpPreview ? (
          <View style={[styles.alert, styles.alertInfo]}>
            <Ionicons name="mail-outline" size={16} color={COLORS.textWarm} />
            <Text style={[styles.alertText, { color: COLORS.textWarm }]}>
              Local verification code (no SMS/Email backend connected):{' '}
              <Text style={styles.bold}>{devOtpPreview}</Text>
            </Text>
          </View>
        ) : null}

        {step === 'REQUEST' ? (
          <View style={styles.formStack}>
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
          </View>
        ) : null}

        {step === 'VERIFY_OTP' ? (
          <View style={styles.formStack}>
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
              />
              <AppButton
                label="Change account"
                variant="outline"
                size="sm"
                onPress={() => setStep('REQUEST')}
              />
            </View>
            <AppButton
              label={submitting ? 'Verifying OTP...' : 'Verify OTP & Continue'}
              onPress={handleVerifyOtp}
              loading={submitting}
              size="lg"
            />
          </View>
        ) : null}

        {step === 'NEW_PASSWORD' ? (
          <View style={styles.formStack}>
            <AppInput
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Create a strong new password"
              isPassword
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
          </View>
        ) : null}

        {step === 'DONE' ? (
          <Link href="/login" asChild>
            <AppButton label="Return to Sign In" onPress={() => {}} size="lg" />
          </Link>
        ) : null}

        <View style={styles.footerRow}>
          <Link href="/login" asChild>
            <Pressable accessibilityRole="link" style={styles.backLink}>
              <Ionicons name="arrow-back" size={14} color={COLORS.brandGoldDark} />
              <Text style={styles.linkText}>Back to Sign In</Text>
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
  },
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
  alertInfo: {
    backgroundColor: COLORS.warmTint,
    borderColor: COLORS.warmBorder,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  bold: {
    fontWeight: '800',
  },
  formStack: {
    gap: 12,
  },
  inlineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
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
  footerRow: {
    alignItems: 'center',
    marginTop: 4,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brandGoldDark,
  },
});
