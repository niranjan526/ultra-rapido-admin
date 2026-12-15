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
      style={{ fontSize: 10, padding: '2px 7px' }}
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
            <h2 className="panel-title">Captains &amp; 4-Step KYC</h2>
            <p className="panel-subtitle">
              Aadhaar, DL, Selfie+ID, RC verification &amp; ride history
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#6b7280' }}>
            <FileCheck2 size={15} />
            <span>{captains.filter((c) => c.kycStatus === 'Pending').length} pending</span>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 8 }}>
          <input
            type="text"
            className="text-input mobile-search-input"
            placeholder="Search rider, plate, zone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select-input"
            style={{ height: 38, fontSize: 12 }}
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

        <div className="mobile-list">
          {filtered.map((cap) => (
            <div key={cap.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{cap.name}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    {cap.phone} · {cap.zone}
                  </div>
                </div>
                <span className={kycBadge(cap.kycStatus)}>{cap.kycStatus}</span>
              </div>

              <div className="mobile-kv-row">
                <span>
                  <strong>{cap.vehicleType}</strong> · {cap.model} ({cap.vehicleNumber})
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Star size={12} fill="#FDCB2D" color="#FDCB2D" /> {cap.rating}
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {docChip('Aadhaar', cap.documents.aadhaar)}
                {docChip('DL', cap.documents.drivingLicense)}
                {docChip('Selfie+ID', cap.documents.selfieWithId)}
                {docChip('RC', cap.documents.rcValid)}
                {docChip('Insurance', cap.documents.insuranceValid)}
              </div>

              <div className="mobile-kv-row">
                <span className={`badge ${cap.driverPassActive ? 'badge-blue' : 'badge-gray'}`}>
                  {cap.driverPassActive ? '₹29 Zero-Comm Active' : 'No ₹29 Pass'}
                </span>
                <span style={{ fontSize: 12, color: '#4b5563' }}>
                  Today ₹{cap.todayEarnings} · Wallet ₹{cap.walletBalance}
                </span>
              </div>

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
            </div>
          ))}
        </div>
      </div>

      {selectedCaptain && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Rider details">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="panel-title">{selectedCaptain.name}</h3>
                <p className="panel-subtitle">
                  {selectedCaptain.phone} · {selectedCaptain.zone} · {selectedCaptain.rating} ★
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
                <div className="detail-label">Plate Number</div>
                <div className="detail-value">{selectedCaptain.vehicleNumber}</div>
              </div>
              <div>
                <div className="detail-label">Status &amp; KYC</div>
                <div className="detail-value">
                  {selectedCaptain.onlineStatus} · {selectedCaptain.kycStatus}
                </div>
              </div>
              <div>
                <div className="detail-label">Earnings &amp; Wallet</div>
                <div className="detail-value">
                  ₹{selectedCaptain.todayEarnings} · Wallet ₹{selectedCaptain.walletBalance}
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Rider Ride History ({captainRides.length})
              </h4>
              {captainRides.length === 0 ? (
                <div style={{ fontSize: 12, color: '#6b7280' }}>No rides recorded in current state.</div>
              ) : (
                <div className="mobile-list">
                  {captainRides.map((r) => (
                    <div key={r.id} className="mobile-item-card">
                      <div className="mobile-item-top">
                        <strong style={{ fontSize: 12 }}>
                          {r.id} · {r.customerName}
                        </strong>
                        <span className="badge badge-gray">{r.status}</span>
                      </div>
                      <div className="mobile-item-meta">
                        {r.pickup} → {r.drop} · ₹{r.fare}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
