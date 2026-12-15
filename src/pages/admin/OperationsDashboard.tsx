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
      label: 'Total Customers',
      value: customers.length,
      sub: `${customers.filter((c) => c.activePass).length} active Ultra Pass holders`,
      icon: Users,
      bg: '#eff6ff',
      color: '#1e40af',
    },
    {
      label: 'Total Riders (Captains)',
      value: `${onlineCaptains.length} / ${captains.length}`,
      sub: `${captains.filter((c) => c.driverPassActive).length} on ₹29 Driver Pass · ${pendingKyc.length} KYC pending`,
      icon: Bike,
      bg: '#dcfce7',
      color: '#166534',
    },
    {
      label: 'Total Bookings / Active',
      value: `${rides.length} (${activeRides.length} live)`,
      sub: `${rides.filter((r) => r.status === 'Searching').length} awaiting rider dispatch`,
      icon: Navigation,
      bg: '#fff3c4',
      color: '#a16207',
    },
    {
      label: 'Completed & Cancelled',
      value: `${completedRides.length} / ${cancelledRides.length}`,
      sub: `${openTickets.length} open safety/SOS tickets`,
      icon: CarFront,
      bg: '#f3e8ff',
      color: '#6b21a8',
    },
    {
      label: 'Revenue & Collections',
      value: `₹${(grossRideRevenue + completedPaymentsTotal).toLocaleString()}`,
      sub: `Pending captain payouts: ₹${pendingPayoutTotal.toLocaleString()}`,
      icon: IndianRupee,
      bg: '#dcfce7',
      color: '#166534',
    },
    {
      label: 'Open SOS / Safety',
      value: openTickets.length,
      sub: `${safetyTickets.filter((t) => t.severity === 'SOS Critical' && t.status !== 'Resolved').length} SOS critical alerts`,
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
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="kpi-grid">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="kpi-card">
              <div className="kpi-top">
                <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>{item.label}</span>
                <div className="kpi-icon-box" style={{ background: item.bg, color: item.color }}>
                  <Icon size={18} />
                </div>
              </div>
              <div className="kpi-value">{item.value}</div>
              <div className="kpi-sub">{item.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Ride Status &amp; Revenue Breakdown</h2>
              <p className="panel-subtitle">Computed directly from active booking and payment records</p>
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

          <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#4e4633', marginBottom: 10 }}>
              Non-Cancelled Ride Fare by Payment Mode
            </div>
            <div className="chart-bar-list">
              {paymentModes.map((pm) => (
                <div key={pm.mode} className="chart-bar-row">
                  <div className="chart-bar-meta">
                    <span>
                      {pm.mode} ({pm.count} ride{pm.count === 1 ? '' : 's'})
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
              <h2 className="panel-title">Recent Activities</h2>
              <p className="panel-subtitle">Latest audited operational &amp; booking actions</p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/notifications')}
            >
              Alerts <ArrowUpRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {auditLogs.slice(0, 5).map((log) => (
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
                <Activity size={15} color="#a16207" style={{ marginTop: 2, flexShrink: 0 }} />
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

      <div className="two-col-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Active Dispatch Queue</h2>
              <p className="panel-subtitle">
                Live rides across Bike, Auto, Car, Maxi Cab &amp; Travels Van
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/rides')}
            >
              Manage Rides <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ride</th>
                  <th>Customer / Route</th>
                  <th>Vehicle</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rides.slice(0, 5).map((ride) => (
                  <tr key={ride.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ride.id}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>PIN {ride.pin}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{ride.customerName}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>
                        {ride.pickup} → {ride.drop}
                      </div>
                    </td>
                    <td>
                      <div>{ride.vehicleType}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        ₹{ride.fare} · {ride.paymentMode}
                      </div>
                    </td>
                    <td>
                      <span className={statusBadgeClass(ride.status)}>{ride.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Captain KYC Approval Queue</h2>
              <p className="panel-subtitle">
                Verify Aadhaar, Driving License, Selfie &amp; RC before going online
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/captains')}
            >
              All Captains <ArrowUpRight size={14} />
            </button>
          </div>

          {pendingKyc.length === 0 ? (
            <div style={{ padding: '24px 0', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
              All Captain KYC submissions are reviewed.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {pendingKyc.map((cap) => (
                <div
                  key={cap.id}
                  style={{
                    border: '1px solid #eceef2',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {cap.name} <span className="badge badge-yellow">{cap.vehicleType}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                      {cap.vehicleNumber} · {cap.zone} · Selfie &amp; Aadhaar submitted
                    </div>
                  </div>
                  <div className="actions-row">
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => updateCaptainKyc(cap.id, 'Approved')}
                    >
                      <CheckCircle2 size={14} /> Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => updateCaptainKyc(cap.id, 'Rejected')}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid #f0f0f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <Users size={16} color="#6b7280" />
              <span>
                <strong>{customers.length}</strong> registered customers ·{' '}
                <strong>{customers.filter((c) => c.activePass).length}</strong> active Ultra Pass
                holders
              </span>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/safety')}
            >
              SOS Queue ({openTickets.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
