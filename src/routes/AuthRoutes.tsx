import { Route } from 'react-router-dom';
import { Lock } from 'lucide-react';

function AuthFallbackNotice() {
  return (
    <div className="auth-page">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="auth-brand">
          <img src="/ultra-logo.png" alt="Ultra Rapido" className="auth-logo" />
          <div style={{ fontWeight: 700, fontSize: 16 }}>Ultra Rapido</div>
        </div>
        <div className="kpi-icon-box" style={{ margin: '0 auto 12px', width: 48, height: 48 }}>
          <Lock size={22} />
        </div>
        <h1 className="auth-title" style={{ fontSize: 22 }}>
          Authentication Required
        </h1>
        <p className="auth-subtitle" style={{ marginTop: 8, lineHeight: 1.6 }}>
          Protected portal routes require an active session. Sign-in, sign-up, and password
          recovery screens are provided by the <code>authentication</code> branch.
        </p>
      </div>
    </div>
  );
}

export function AuthRoutes() {
  return <Route path="/login" element={<AuthFallbackNotice />} />;
}
