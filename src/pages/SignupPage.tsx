import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  User,
  UserCog,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AccountRole } from '../types/auth';
import {
  evaluatePasswordStrength,
  validateEmail,
  validateMobile,
  validateName,
} from '../utils/authValidation';
import '../styles/auth.css';

interface SignupErrors {
  name?: string;
  email?: string;
  phone?: string;
  zone?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [accountRole, setAccountRole] = useState<AccountRole>('ADMIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState('Hyderabad');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        navigate('/login', {
          state: { signupSuccessMessage: result.message },
        });
      }, 900);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card auth-card-wide">
        <div className="auth-brand">
          <img src="/ultra-logo.png" alt="Ultra Rapido" className="auth-logo" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Ultra Rapido</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Portal &amp; Account Registration</div>
          </div>
        </div>

        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle" style={{ marginBottom: 16 }}>
          Register as a City Admin, Super Admin, or Customer account.
        </p>

        {errorMessage && (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="auth-alert auth-alert-success" role="status">
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="role-switcher role-switcher-3">
          <button
            type="button"
            className={`role-tab ${accountRole === 'ADMIN' ? 'active' : ''}`}
            onClick={() => setAccountRole('ADMIN')}
          >
            <UserCog size={14} /> Admin
          </button>
          <button
            type="button"
            className={`role-tab ${accountRole === 'SUPER_ADMIN' ? 'active' : ''}`}
            onClick={() => setAccountRole('SUPER_ADMIN')}
          >
            <ShieldCheck size={14} /> Super Admin
          </button>
          <button
            type="button"
            className={`role-tab ${accountRole === 'CUSTOMER' ? 'active' : ''}`}
            onClick={() => setAccountRole('CUSTOMER')}
          >
            <User size={14} /> Customer
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="input-group">
            <label className="input-label" htmlFor="signup-name">
              Full Name
            </label>
            <input
              id="signup-name"
              type="text"
              className={`text-input ${errors.name ? 'input-error' : ''}`}
              placeholder="e.g. Kavya Nair"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="signup-email">
              Email Address
            </label>
            <input
              id="signup-email"
              type="email"
              className={`text-input ${errors.email ? 'input-error' : ''}`}
              placeholder="kavya@ultrarapido.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="input-group">
              <label className="input-label" htmlFor="signup-phone">
                Mobile Number
              </label>
              <input
                id="signup-phone"
                type="tel"
                className={`text-input ${errors.phone ? 'input-error' : ''}`}
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
            </div>

            <div className="input-group">
              <label className="input-label" htmlFor="signup-zone">
                City / Zone
              </label>
              <input
                id="signup-zone"
                type="text"
                className={`text-input ${errors.zone ? 'input-error' : ''}`}
                placeholder="Hyderabad"
                value={accountRole === 'SUPER_ADMIN' ? 'All Cities' : zone}
                disabled={accountRole === 'SUPER_ADMIN'}
                onChange={(e) => setZone(e.target.value)}
              />
              {errors.zone && <span className="field-error">{errors.zone}</span>}
            </div>
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="signup-password">
              Password
            </label>
            <div className="input-with-toggle">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                className={`text-input ${errors.password ? 'input-error' : ''}`}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {errors.password && <span className="field-error">{errors.password}</span>}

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
            <label className="input-label" htmlFor="signup-confirm-password">
              Confirm Password
            </label>
            <div className="input-with-toggle">
              <input
                id="signup-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                className={`text-input ${errors.confirmPassword ? 'input-error' : ''}`}
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>

          <div>
            <label className="terms-row">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              <span>
                I accept the Ultra Rapido Operations Terms of Service, Privacy Policy, and Role-Based
                Security Guidelines.
              </span>
            </label>
            {errors.terms && <div className="field-error" style={{ marginTop: 4 }}>{errors.terms}</div>}
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            <UserPlus size={16} />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer-text">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
