import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Bike,
  CarFront,
  CheckCircle2,
  Clock,
  IndianRupee,
  Navigation,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';

export function OperationsDashboard() {
  const {
    rides,
    captains,
    customers,
    safetyTickets,
    transactions,
    payouts,
    auditLogs,
    updateCaptainKyc,
  } = useAdmin();
  const navigate = useNavigate();

  const activeRides = rides.filter(
    (r) => r.status === 'Searching' || r.status === 'Captain Assigned' || r.status === 'On Trip'
  );
  const completedRides = rides.filter((r) => r.status === 'Completed');
  const cancelledRides = rides.filter((r) => r.status === 'Cancelled');
  const onlineCaptains = captains.filter((c) => c.onlineStatus !== 'Offline');
  const pendingKyc = captains.filter((c) => c.kycStatus === 'Pending');
  const openTickets = safetyTickets.filter((t) => t.status !== 'Resolved');

  const grossRideRevenue = rides
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + r.fare, 0);
  const completedPaymentsTotal = transactions
    .filter((t) => t.status === 'Completed' && t.kind !== 'Captain Payout')
    .reduce((sum, t) => sum + t.amount, 0);
  const pendingPayoutTotal = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const kpis = [
    {
      label: 'Customers',
      value: customers.length,
      sub: `${customers.filter((c) => c.activePass).length} on Pass`,
      icon: Users,
      bg: '#eff6ff',
      color: '#1e40af',
    },
    {
      label: 'Riders Online',
      value: `${onlineCaptains.length}/${captains.length}`,
      sub: `${pendingKyc.length} KYC pending`,
      icon: Bike,
      bg: '#dcfce7',
      color: '#166534',
    },
    {
      label: 'Bookings (Live)',
      value: `${rides.length} (${activeRides.length})`,
      sub: `${rides.filter((r) => r.status === 'Searching').length} awaiting rider`,
      icon: Navigation,
      bg: '#fff3c4',
      color: '#a16207',
    },
    {
      label: 'Done / Cancelled',
      value: `${completedRides.length} / ${cancelledRides.length}`,
      sub: `${openTickets.length} safety open`,
      icon: CarFront,
      bg: '#f3e8ff',
      color: '#6b21a8',
    },
    {
      label: 'Revenue Total',
      value: `₹${(grossRideRevenue + completedPaymentsTotal).toLocaleString()}`,
      sub: `Pending payouts ₹${pendingPayoutTotal.toLocaleString()}`,
      icon: IndianRupee,
      bg: '#dcfce7',
      color: '#166534',
    },
    {
      label: 'Open SOS',
      value: openTickets.length,
      sub: `${safetyTickets.filter((t) => t.severity === 'SOS Critical' && t.status !== 'Resolved').length} critical alerts`,
      icon: ShieldAlert,
      bg: '#fee2e2',
      color: '#991b1b',
    },
  ];

  const statusBreakdown = [
    { label: 'Active (Searching / Assigned / On Trip)', count: activeRides.length, color: '#2563eb' },
    { label: 'Completed Rides', count: completedRides.length, color: '#16a34a' },
    { label: 'Cancelled Rides', count: cancelledRides.length, color: '#dc2626' },
  ];
  const maxRideCount = Math.max(rides.length, 1);

  const paymentModes = (['UPI', 'Ultra Pass', 'Ultra Wallet', 'Cash'] as const).map((mode) => {
    const modeRides = rides.filter((r) => r.paymentMode === mode && r.status !== 'Cancelled');
    return {
      mode,
      count: modeRides.length,
      amount: modeRides.reduce((s, r) => s + r.fare, 0),
    };
  });
  const maxPaymentAmt = Math.max(...paymentModes.map((p) => p.amount), 1);

  const statusBadgeClass = (status: string) => {
    if (status === 'Completed' || status === 'Approved') return 'badge badge-green';
    if (status === 'On Trip' || status === 'Captain Assigned') return 'badge badge-blue';
    if (status === 'Searching' || status === 'Pending') return 'badge badge-yellow';
    return 'badge badge-red';
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="kpi-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="kpi-card">
              <div className="kpi-top">
                <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280' }}>{item.label}</span>
                <div className="kpi-icon-box" style={{ background: item.bg, color: item.color, width: 28, height: 28 }}>
                  <Icon size={15} />
                </div>
              </div>
              <div className="kpi-value">{item.value}</div>
              <div className="kpi-sub" style={{ fontSize: 11 }}>{item.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Ride Status &amp; Revenue Breakdown</h2>
            <p className="panel-subtitle">Computed from active bookings &amp; payments</p>
          </div>
          <Clock size={16} color="#a16207" />
        </div>

        <div className="chart-bar-list">
          {statusBreakdown.map((item) => (
            <div key={item.label} className="chart-bar-row">
              <div className="chart-bar-meta">
                <span>{item.label}</span>
                <span>
                  {item.count} / {rides.length}
                </span>
              </div>
              <div className="chart-track">
                <div
                  className="chart-fill"
                  style={{
                    width: `${Math.round((item.count / maxRideCount) * 100)}%`,
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#4e4633', marginBottom: 8 }}>
            Fare Volume by Payment Mode
          </div>
          <div className="chart-bar-list">
            {paymentModes.map((pm) => (
              <div key={pm.mode} className="chart-bar-row">
                <div className="chart-bar-meta">
                  <span>
                    {pm.mode} ({pm.count})
                  </span>
                  <span>₹{pm.amount.toLocaleString()}</span>
                </div>
                <div className="chart-track">
                  <div
                    className="chart-fill"
                    style={{ width: `${Math.round((pm.amount / maxPaymentAmt) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Active Dispatch Queue</h2>
            <p className="panel-subtitle">Live rides across all 6 vehicle classes</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/rides')}
          >
            All Rides <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="mobile-list">
          {rides.slice(0, 4).map((ride) => (
            <div key={ride.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    {ride.id} · {ride.customerName}
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>
                    PIN {ride.pin} · {ride.vehicleType} · ₹{ride.fare} ({ride.paymentMode})
                  </div>
                </div>
                <span className={statusBadgeClass(ride.status)}>{ride.status}</span>
              </div>
              <div className="mobile-item-meta">
                {ride.pickup} → {ride.drop}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Captain KYC Approval Queue</h2>
            <p className="panel-subtitle">Verify Aadhaar, DL, Selfie &amp; RC</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/captains')}
          >
            All Riders <ArrowUpRight size={13} />
          </button>
        </div>

        {pendingKyc.length === 0 ? (
          <div style={{ padding: '16px 0', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
            All Captain KYC submissions are reviewed.
          </div>
        ) : (
          <div className="mobile-list">
            {pendingKyc.map((cap) => (
              <div key={cap.id} className="mobile-item-card">
                <div className="mobile-item-top">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{cap.name}</div>
                    <div style={{ fontSize: 11, color: '#6b7280' }}>
                      {cap.vehicleNumber} · {cap.zone}
                    </div>
                  </div>
                  <span className="badge badge-yellow">{cap.vehicleType}</span>
                </div>
                <div className="actions-row">
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => updateCaptainKyc(cap.id, 'Approved')}
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => updateCaptainKyc(cap.id, 'Rejected')}
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Recent Activities</h2>
            <p className="panel-subtitle">Latest audited operational actions</p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => navigate('/notifications')}
          >
            Alerts <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="mobile-list">
          {auditLogs.slice(0, 4).map((log) => (
            <div
              key={log.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                padding: '10px',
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
                  {log.actorName} · {log.timestamp}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
