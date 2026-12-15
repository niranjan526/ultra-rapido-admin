import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { PortalRole } from '../types/auth';
import { validateIdentifier } from '../utils/authValidation';
import '../styles/auth.css';

interface LocationState {
  from?: { pathname?: string };
  signupSuccessMessage?: string;
}

export function LoginPage() {
  const { login, loginWithCredentials } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LocationState | null) ?? null;

  const [role, setRole] = useState<PortalRole>('ADMIN');
  const [identifier, setIdentifier] = useState('kiran.admin@ultrarapido.in');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(
    locationState?.signupSuccessMessage ?? null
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

  const resolveRedirectPath = (signedRole: PortalRole) => {
    const requested = locationState?.from?.pathname;
    if (requested && requested !== '/login' && requested !== '/signup') {
      return requested;
    }
    return signedRole === 'SUPER_ADMIN' ? '/super/overview' : '/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const idError = validateIdentifier(identifier);
    const pwdError = !password ? 'Password is required.' : password.length < 6 ? 'Password must be at least 6 characters.' : null;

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
      navigate(resolveRedirectPath(result.data.role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemo = (demoRole: PortalRole) => {
    const demoEmail =
      demoRole === 'SUPER_ADMIN'
        ? 'superadmin@ultrarapido.in'
        : 'ops.bangalore@ultrarapido.in';
    login(demoRole, demoEmail);
    navigate(resolveRedirectPath(demoRole), { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <img src="/ultra-logo.png" alt="Ultra Rapido" className="auth-logo" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Ultra Rapido</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Command &amp; Governance Portal</div>
          </div>
        </div>

        <h1 className="auth-title">Sign in to Portal</h1>
        <p className="auth-subtitle" style={{ marginBottom: 16 }}>
          Sign in with your email or mobile number to manage live rides, Captain KYC, and Ultra Passes.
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

        <div className="role-switcher">
          <button
            type="button"
            className={`role-tab ${role === 'ADMIN' ? 'active' : ''}`}
            onClick={() => handleRoleSelect('ADMIN')}
          >
            <UserCog size={16} /> Admin (City Ops)
          </button>
          <button
            type="button"
            className={`role-tab ${role === 'SUPER_ADMIN' ? 'active' : ''}`}
            onClick={() => handleRoleSelect('SUPER_ADMIN')}
          >
            <ShieldCheck size={16} /> Super Admin
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="input-group">
            <label className="input-label" htmlFor="portal-identifier">
              Work Email or Mobile Number
            </label>
            <input
              id="portal-identifier"
              type="text"
              className={`text-input ${fieldErrors.identifier ? 'input-error' : ''}`}
              placeholder="name@ultrarapido.in or 9848000002"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
            />
            {fieldErrors.identifier && <span className="field-error">{fieldErrors.identifier}</span>}
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="portal-password">
              Password
            </label>
            <div className="input-with-toggle">
              <input
                id="portal-password"
                type={showPassword ? 'text' : 'password'}
                className={`text-input ${fieldErrors.password ? 'input-error' : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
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
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          </div>

          <div className="auth-links-row">
            <span style={{ fontSize: 12, color: '#6b7280' }}>
              Default password: <code>Password@123</code>
            </span>
            <Link to="/forgot-password" className="auth-link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: 4 }}
            disabled={submitting}
          >
            <Lock size={16} />
            {submitting
              ? 'Verifying...'
              : `Enter ${role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin'} Console`}
            <ArrowRight size={16} />
          </button>
        </form>

        <div
          style={{
            marginTop: 22,
            paddingTop: 18,
            borderTop: '1px solid #f0f0f0',
          }}
        >
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, fontWeight: 500 }}>
            Instant Demo Access
          </div>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              onClick={() => quickDemo('ADMIN')}
            >
              Demo as City Admin
            </button>
            <button
              type="button"
              className="btn btn-dark btn-sm"
              style={{ flex: 1 }}
              onClick={() => quickDemo('SUPER_ADMIN')}
            >
              Demo as Super Admin
            </button>
          </div>
        </div>

        <div className="auth-footer-text">
          New to Ultra Rapido?{' '}
          <Link to="/signup" className="auth-link">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
