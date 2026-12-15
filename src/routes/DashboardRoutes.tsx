import { Outlet, Route, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function DashboardShell() {
  return <Outlet />;
}

function ProtectedSessionStub() {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  if (!session) return null;

  return (
    <div className="auth-page">
      <div className="auth-card" style={{ maxWidth: 500 }}>
        <div className="auth-brand">
          <img src="/ultra-logo.png" alt="Ultra Rapido" className="auth-logo" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Ultra Rapido</div>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Protected Session Verified</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 14,
            borderRadius: 12,
            background: '#dcfce7',
            color: '#166534',
            marginBottom: 16,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <ShieldCheck size={18} />
          Authenticated session active — protected route access granted.
        </div>

        <div style={{ display: 'grid', gap: 10, fontSize: 13, marginBottom: 20 }}>
          <div>
            <strong>Name:</strong> {session.name}
          </div>
          <div>
            <strong>Email:</strong> {session.email}
          </div>
          <div>
            <strong>Mobile:</strong> {session.phone}
          </div>
          <div>
            <strong>Role:</strong> {session.role} ({session.zone})
          </div>
        </div>

        <button
          type="button"
          className="btn btn-dark btn-lg"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export function DashboardRoutes() {
  return <Route path="/dashboard" element={<ProtectedSessionStub />} />;
}
