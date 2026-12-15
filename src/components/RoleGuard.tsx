import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Crown, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (session.accountRole === 'CUSTOMER') {
    return <CustomerPortalBlocked />;
  }

  return <>{children}</>;
}

function CustomerPortalBlocked() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="auth-page">
      <div className="panel-card" style={{ maxWidth: 480, textAlign: 'center', alignItems: 'center' }}>
        <div className="kpi-icon-box" style={{ width: 56, height: 56, borderRadius: 16, background: '#fee2e2', color: '#dc2626' }}>
          <ShieldAlert size={26} />
        </div>
        <h2 className="panel-title" style={{ fontSize: 20 }}>
          Admin Portal Access Restricted
        </h2>
        <p className="panel-subtitle" style={{ fontSize: 14, lineHeight: 1.6 }}>
          Signed in as <strong>{session?.name}</strong> ({session?.email}) with a{' '}
          <strong>Customer</strong> account. Admin Operations and Super Admin routes require an
          authorized staff account.
        </p>
        <button
          type="button"
          className="btn btn-dark"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          <LogOut size={15} />
          Sign Out &amp; Switch Account
        </button>
      </div>
    </div>
  );
}

export function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { session, switchRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (session.accountRole === 'CUSTOMER') {
    return <CustomerPortalBlocked />;
  }

  if (session.role !== 'SUPER_ADMIN') {
    return (
      <div
        className="panel-card"
        style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center', alignItems: 'center' }}
      >
        <div className="kpi-icon-box" style={{ width: 56, height: 56, borderRadius: 16 }}>
          <Lock size={26} />
        </div>
        <h2 className="panel-title" style={{ fontSize: 20 }}>
          Super Admin Access Required
        </h2>
        <p className="panel-subtitle" style={{ fontSize: 14, lineHeight: 1.6 }}>
          You are currently signed in as an <strong>Admin ({session.zone})</strong>.
          Pass pricing, fare/surge rules, finance payouts, and RBAC audit logs are
          restricted to <strong>Super Admin</strong> accounts.
        </p>
        <div className="actions-row" style={{ marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate('/dashboard')}
          >
            Back to Admin Overview
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => switchRole('SUPER_ADMIN')}
          >
            <Crown size={15} />
            Switch to Super Admin
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
