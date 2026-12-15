import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  Ticket,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  Activity,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';

export function SuperOverviewPage() {
  const { rides, captains, passPlans, payouts, adminUsers, auditLogs } = useAdmin();
  const navigate = useNavigate();

  const grossRideRevenue = rides
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + r.fare, 0);
  const driverPassRevenue = captains.filter((c) => c.driverPassActive).length * 29;
  const activePlans = passPlans.filter((p) => p.active).length;
  const pendingPayoutTotal = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const cityZones = [
    { zone: 'Indiranagar & Koramangala', activeCaptains: 3, demandIndex: '1.35x Peak', fillPct: 86 },
    { zone: 'HSR & Silk Board', activeCaptains: 2, demandIndex: '1.15x Moderate', fillPct: 72 },
    { zone: 'Electronic City & Whitefield', activeCaptains: 2, demandIndex: '1.0x Normal', fillPct: 64 },
  ];

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>Gross Trip Volume</span>
            <div className="kpi-icon-box" style={{ background: '#fff3c4', color: '#a16207' }}>
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="kpi-value">₹{(grossRideRevenue + driverPassRevenue).toLocaleString()}</div>
          <div className="kpi-sub">
            Includes ₹{driverPassRevenue} from ₹29 Captain Zero-Commission Passes
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>Active Pass Catalog</span>
            <div className="kpi-icon-box" style={{ background: '#dbeafe', color: '#1e40af' }}>
              <Ticket size={18} />
            </div>
          </div>
          <div className="kpi-value">
            {activePlans} / {passPlans.length}
          </div>
          <div className="kpi-sub">Route Pass &amp; Distance Pass (Self &amp; Shared up to 7 pax)</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>Pending UPI Payouts</span>
            <div className="kpi-icon-box" style={{ background: '#dcfce7', color: '#166534' }}>
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="kpi-value">₹{pendingPayoutTotal.toLocaleString()}</div>
          <div className="kpi-sub">
            {payouts.filter((p) => p.status === 'Pending').length} Captain withdrawal requests queued
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>Portal Admins (RBAC)</span>
            <div className="kpi-icon-box" style={{ background: '#f3e8ff', color: '#6b21a8' }}>
              <ShieldCheck size={18} />
            </div>
          </div>
          <div className="kpi-value">{adminUsers.filter((a) => a.status === 'Active').length}</div>
          <div className="kpi-sub">{auditLogs.length} audited governance actions logged</div>
        </div>
      </div>

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Zone Supply &amp; Surge Health</h2>
              <p className="panel-subtitle">Bengaluru cluster telemetry across 6 vehicle classes</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/super/pricing')}
            >
              Surge Engine <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gap: 16 }}>
            {cityZones.map((z) => (
              <div key={z.zone}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 13,
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{z.zone}</span>
                  <span style={{ color: '#6b7280' }}>
                    {z.demandIndex} · {z.fillPct}% Fulfillment
                  </span>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 999,
                    background: '#f1f3f5',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${z.fillPct}%`,
                      height: '100%',
                      background: z.fillPct >= 80 ? '#FDCB2D' : '#1A1C1C',
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: 20,
              padding: 14,
              borderRadius: 12,
              background: '#fff8f1',
              border: '1px solid #fde68a',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 13 }}>
              <strong>Ultra Pass Governance:</strong> Configure Distance Pass (25–100+ KM) &amp; Shared Ride
              (max 7 passengers) rules.
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/super/passes')}
            >
              Configure Passes
            </button>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent Governance Audit Trail</h2>
              <p className="panel-subtitle">Immutable log of Admin and Super Admin mutations</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/super/admins')}
            >
              Full RBAC &amp; Logs <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {auditLogs.slice(0, 6).map((log) => (
              <div
                key={log.id}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: '#fafafa',
                  border: '1px solid #f0f0f0',
                }}
              >
                <Activity size={16} color="#a16207" style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    {log.action}{' '}
                    <span style={{ fontWeight: 400, color: '#6b7280' }}>→ {log.target}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                    {log.actorName} ({log.actorRole}) · {log.timestamp}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
