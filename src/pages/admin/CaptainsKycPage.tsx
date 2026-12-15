import { useState } from 'react';
import { Ban, CheckCircle2, Eye, FileCheck2, Star, X, XCircle } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import type { CaptainRecord } from '../../types/admin';

const KYC_FILTERS: Array<'All' | CaptainRecord['kycStatus']> = [
  'All',
  'Pending',
  'Approved',
  'Rejected',
  'Suspended',
];

export function CaptainsKycPage() {
  const { captains, rides, updateCaptainKyc } = useAdmin();
  const { confirmAction } = useNotifications();
  const [filter, setFilter] = useState<'All' | CaptainRecord['kycStatus']>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | CaptainRecord['onlineStatus']>('All');
  const [search, setSearch] = useState('');
  const [selectedCaptain, setSelectedCaptain] = useState<CaptainRecord | null>(null);

  const filtered = captains.filter((c) => {
    const matchesKyc = filter === 'All' || c.kycStatus === filter;
    const matchesAvail = availabilityFilter === 'All' || c.onlineStatus === availabilityFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.vehicleNumber.toLowerCase().includes(q) ||
      c.zone.toLowerCase().includes(q);
    return matchesKyc && matchesAvail && matchesQuery;
  });

  const kycBadge = (status: CaptainRecord['kycStatus']) => {
    if (status === 'Approved') return 'badge badge-green';
    if (status === 'Pending') return 'badge badge-yellow';
    return 'badge badge-red';
  };

  const docChip = (label: string, ok: boolean) => (
    <span
      key={label}
      className={`badge ${ok ? 'badge-green' : 'badge-red'}`}
      style={{ fontSize: 11, padding: '2px 7px' }}
    >
      {ok ? '✓' : '✗'} {label}
    </span>
  );

  const handleSensitiveKyc = (cap: CaptainRecord, nextStatus: 'Rejected' | 'Suspended') => {
    confirmAction({
      title: `${nextStatus === 'Rejected' ? 'Reject' : 'Suspend'} ${cap.name}?`,
      message:
        nextStatus === 'Rejected'
          ? `Rejecting KYC will prevent ${cap.name} (${cap.vehicleNumber}) from going online.`
          : `Suspending ${cap.name} will revoke active dispatch eligibility until re-approved.`,
      confirmLabel: nextStatus === 'Rejected' ? 'Reject KYC' : 'Suspend Rider',
      tone: 'danger',
      onConfirm: () => updateCaptainKyc(cap.id, nextStatus),
    });
  };

  const captainRides = selectedCaptain
    ? rides.filter((r) => r.captainName === selectedCaptain.name)
    : [];

  return (
    <>
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Captains &amp; 4-Step KYC Verification</h2>
            <p className="panel-subtitle">
              Inspect Aadhaar, Driving License, Selfie with ID, RC, vehicle details &amp; ride history.
            </p>
          </div>
          <div className="actions-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#6b7280' }}>
              <FileCheck2 size={16} />
              <span>{captains.filter((c) => c.kycStatus === 'Pending').length} awaiting review</span>
            </div>
            <input
              type="text"
              className="text-input"
              style={{ width: 230 }}
              placeholder="Search rider, plate, zone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="panel-header" style={{ gap: 10 }}>
          <div className="filter-bar">
            {KYC_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`chip ${filter === status ? 'active' : ''}`}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            className="select-input"
            style={{ height: 36, fontSize: 12 }}
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(e.target.value as 'All' | CaptainRecord['onlineStatus'])
            }
            aria-label="Filter by rider availability"
          >
            <option value="All">All Availability</option>
            <option value="Online">Online</option>
            <option value="On Trip">On Trip</option>
            <option value="Offline">Offline</option>
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Captain</th>
                <th>Vehicle &amp; Zone</th>
                <th>Document Verification</th>
                <th>Driver Pass &amp; Wallet</th>
                <th>KYC Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cap) => (
                <tr key={cap.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{cap.name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{cap.phone}</div>
                    <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Star size={12} fill="#FDCB2D" color="#FDCB2D" /> {cap.rating} ·{' '}
                      <span className="badge badge-gray">{cap.onlineStatus}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{cap.vehicleType}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {cap.model} · <strong>{cap.vehicleNumber}</strong>
                    </div>
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>{cap.zone}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 260 }}>
                      {docChip('Aadhaar', cap.documents.aadhaar)}
                      {docChip('DL', cap.documents.drivingLicense)}
                      {docChip('Selfie+ID', cap.documents.selfieWithId)}
                      {docChip('RC', cap.documents.rcValid)}
                      {docChip('Insurance', cap.documents.insuranceValid)}
                    </div>
                  </td>
                  <td>
                    <div>
                      <span className={`badge ${cap.driverPassActive ? 'badge-blue' : 'badge-gray'}`}>
                        {cap.driverPassActive ? '₹29 Zero-Comm Active' : 'No ₹29 Pass'}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                      Today: ₹{cap.todayEarnings} · Wallet: ₹{cap.walletBalance}
                    </div>
                  </td>
                  <td>
                    <span className={kycBadge(cap.kycStatus)}>{cap.kycStatus}</span>
                  </td>
                  <td>
                    <div className="actions-row">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setSelectedCaptain(cap)}
                      >
                        <Eye size={13} /> Details
                      </button>
                      {cap.kycStatus !== 'Approved' && (
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => updateCaptainKyc(cap.id, 'Approved')}
                        >
                          <CheckCircle2 size={13} /> Approve
                        </button>
                      )}
                      {cap.kycStatus === 'Pending' && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleSensitiveKyc(cap, 'Rejected')}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      )}
                      {cap.kycStatus === 'Approved' && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleSensitiveKyc(cap, 'Suspended')}
                        >
                          <Ban size={13} /> Suspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCaptain && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Rider details">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="panel-title">{selectedCaptain.name}</h3>
                <p className="panel-subtitle">
                  {selectedCaptain.phone} · {selectedCaptain.zone} · Rating {selectedCaptain.rating} ★
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedCaptain(null)}
              >
                <X size={14} /> Close
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <div className="detail-label">Vehicle</div>
                <div className="detail-value">
                  {selectedCaptain.vehicleType} ({selectedCaptain.model})
                </div>
              </div>
              <div>
                <div className="detail-label">Registration Plate</div>
                <div className="detail-value">{selectedCaptain.vehicleNumber}</div>
              </div>
              <div>
                <div className="detail-label">Availability &amp; KYC</div>
                <div className="detail-value">
                  {selectedCaptain.onlineStatus} · {selectedCaptain.kycStatus}
                </div>
              </div>
              <div>
                <div className="detail-label">Earnings &amp; Wallet</div>
                <div className="detail-value">
                  Today ₹{selectedCaptain.todayEarnings} · Wallet ₹{selectedCaptain.walletBalance}
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Rider Ride History ({captainRides.length} matching records)
              </h4>
              {captainRides.length === 0 ? (
                <div style={{ fontSize: 12, color: '#6b7280' }}>No rides recorded in current state.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ride</th>
                        <th>Customer &amp; Route</th>
                        <th>Fare</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {captainRides.map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 700 }}>{r.id}</td>
                          <td>
                            <div>{r.customerName}</div>
                            <div style={{ fontSize: 11, color: '#6b7280' }}>
                              {r.pickup} → {r.drop}
                            </div>
                          </td>
                          <td>₹{r.fare}</td>
                          <td>
                            <span className="badge badge-gray">{r.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
