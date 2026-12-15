import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  evaluatePasswordStrength,
  validateIdentifier,
  validateOtp,
} from '../utils/authValidation';
import '../styles/auth.css';

type ResetStep = 'REQUEST' | 'VERIFY_OTP' | 'NEW_PASSWORD' | 'DONE';

export function ForgotPasswordPage() {
  const { requestPasswordResetOtp, verifyResetOtp, resetPassword } = useAuth();

  const [step, setStep] = useState<ResetStep>('REQUEST');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtpPreview, setDevOtpPreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/ultra-logo.png" alt="Ultra Rapido" className="auth-logo" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Ultra Rapido</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Account Recovery &amp; OTP Reset</div>
          </div>
        </div>

        <h1 className="auth-title">Reset Password</h1>
        <p className="auth-subtitle" style={{ marginBottom: 16 }}>
          Verify your registered email or mobile number via 6-digit OTP.
        </p>

        <div className="step-pills">
          <div className={`step-pill ${step === 'REQUEST' ? 'active' : 'done'}`}>1. Identify</div>
          <div
            className={`step-pill ${
              step === 'VERIFY_OTP' ? 'active' : step === 'NEW_PASSWORD' || step === 'DONE' ? 'done' : ''
            }`}
          >
            2. Verify OTP
          </div>
          <div
            className={`step-pill ${
              step === 'NEW_PASSWORD' ? 'active' : step === 'DONE' ? 'done' : ''
            }`}
          >
            3. New Password
          </div>
        </div>

        {errorMessage && (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {statusMessage && (
          <div className="auth-alert auth-alert-success" role="status">
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{statusMessage}</span>
          </div>
        )}

        {step === 'VERIFY_OTP' && devOtpPreview && (
          <div className="auth-alert auth-alert-info">
            <MailCheck size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Local verification code (no SMS/Email backend connected): <strong>{devOtpPreview}</strong>
            </span>
          </div>
        )}

        {step === 'REQUEST' && (
          <form className="form-stack" onSubmit={handleRequestOtp} noValidate>
            <div className="input-group">
              <label className="input-label" htmlFor="forgot-identifier">
                Registered Email or Mobile Number
              </label>
              <input
                id="forgot-identifier"
                type="text"
                className="text-input"
                placeholder="kiran.admin@ultrarapido.in or 9848000002"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              <KeyRound size={16} />
              {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
            </button>
          </form>
        )}

        {step === 'VERIFY_OTP' && (
          <form className="form-stack" onSubmit={handleVerifyOtp} noValidate>
            <div className="input-group">
              <label className="input-label" htmlFor="forgot-otp">
                6-Digit Verification OTP
              </label>
              <input
                id="forgot-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="text-input"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </div>

            <div className="auth-links-row">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleResendOtp}
                disabled={cooldown > 0}
              >
                <RefreshCw size={13} />
                {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setStep('REQUEST')}
              >
                Change account
              </button>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Verifying OTP...' : 'Verify OTP & Continue'}
            </button>
          </form>
        )}

        {step === 'NEW_PASSWORD' && (
          <form className="form-stack" onSubmit={handleResetPassword} noValidate>
            <div className="input-group">
              <label className="input-label" htmlFor="reset-new-password">
                New Password
              </label>
              <div className="input-with-toggle">
                <input
                  id="reset-new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  className="text-input"
                  placeholder="Create a strong new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <div className="password-rules">
                <span className={`password-rule ${strength.minLength ? 'met' : ''}`}>
                  {strength.minLength ? '✓' : '•'} 8+ characters
                </span>
                <span className={`password-rule ${strength.hasUpper ? 'met' : ''}`}>
                  {strength.hasUpper ? '✓' : '•'} Uppercase letter
                </span>
                <span className={`password-rule ${strength.hasLower ? 'met' : ''}`}>
                  {strength.hasLower ? '✓' : '•'} Lowercase letter
                </span>
                <span className={`password-rule ${strength.hasNumber ? 'met' : ''}`}>
                  {strength.hasNumber ? '✓' : '•'} Number (0–9)
                </span>
                <span className={`password-rule ${strength.hasSpecial ? 'met' : ''}`}>
                  {strength.hasSpecial ? '✓' : '•'} Special character
                </span>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="reset-confirm-password">
                Confirm New Password
              </label>
              <div className="input-with-toggle">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="text-input"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              {submitting ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        )}

        {step === 'DONE' && (
          <Link to="/login" className="btn btn-primary btn-lg" style={{ textDecoration: 'none' }}>
            Return to Sign In
          </Link>
        )}

        <div className="auth-footer-text">
          <Link to="/login" className="auth-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
