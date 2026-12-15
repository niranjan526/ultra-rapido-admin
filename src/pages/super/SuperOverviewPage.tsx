import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  IndianRupee,
  ShieldCheck,
  Ticket,
  TrendingUp,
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
    { zone: 'Indiranagar & Koramangala', demandIndex: '1.35x Peak', fillPct: 86 },
    { zone: 'HSR & Silk Board', demandIndex: '1.15x Moderate', fillPct: 72 },
    { zone: 'Electronic City & Whitefield', demandIndex: '1.0x Normal', fillPct: 64 },
  ];

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Gross Volume</span>
            <div className="kpi-icon-box" style={{ background: '#fff3c4', color: '#a16207', width: 28, height: 28 }}>
              <IndianRupee size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{(grossRideRevenue + driverPassRevenue).toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>
            +₹{driverPassRevenue} Driver Passes
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Pass Catalog</span>
            <div className="kpi-icon-box" style={{ background: '#dbeafe', color: '#1e40af', width: 28, height: 28 }}>
              <Ticket size={15} />
            </div>
          </div>
          <div className="kpi-value">
            {activePlans} / {passPlans.length}
          </div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>Route &amp; Distance Passes</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Pending UPI</span>
            <div className="kpi-icon-box" style={{ background: '#dcfce7', color: '#166534', width: 28, height: 28 }}>
              <TrendingUp size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{pendingPayoutTotal.toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>
            {payouts.filter((p) => p.status === 'Pending').length} requests queued
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>Portal Admins</span>
            <div className="kpi-icon-box" style={{ background: '#f3e8ff', color: '#6b21a8', width: 28, height: 28 }}>
              <ShieldCheck size={15} />
            </div>
          </div>
          <div className="kpi-value">{adminUsers.filter((a) => a.status === 'Active').length}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>{auditLogs.length} audit logs</div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Zone Supply &amp; Surge Health</h2>
            <p className="panel-subtitle">Cluster telemetry across 6 vehicle classes</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/super/pricing')}
          >
            Surge <ArrowUpRight size={13} />
          </button>
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {cityZones.map((z) => (
            <div key={z.zone}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                <span style={{ fontWeight: 600 }}>{z.zone}</span>
                <span style={{ color: '#6b7280' }}>
                  {z.demandIndex} · {z.fillPct}%
                </span>
              </div>
              <div className="chart-track">
                <div
                  className="chart-fill"
                  style={{
                    width: `${z.fillPct}%`,
                    background: z.fillPct >= 80 ? '#FDCB2D' : '#1A1C1C',
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: '#fff8f1',
            border: '1px solid #fde68a',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12 }}>
            <strong>Ultra Pass Governance:</strong> Configure Distance Pass (25–100+ KM) &amp; Shared Ride
            (max 7 pax) rules.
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
            <p className="panel-subtitle">Admin and Super Admin mutations</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/super/admins')}
          >
            RBAC <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="mobile-list">
          {auditLogs.slice(0, 5).map((log) => (
            <div
              key={log.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                padding: 10,
                borderRadius: 10,
                background: '#fafafa',
                border: '1px solid #f0f0f0',
              }}
            >
              <Activity size={14} color="#a16207" style={{ marginTop: 2, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>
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
  );
}
