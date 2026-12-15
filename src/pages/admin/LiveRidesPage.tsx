import { useState } from 'react';
import {
  CheckCircle,
  Eye,
  KeyRound,
  MapPin,
  RefreshCw,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import type { RideRecord } from '../../types/admin';

const STATUS_FILTERS: Array<'All' | RideRecord['status']> = [
  'All',
  'Searching',
  'Captain Assigned',
  'On Trip',
  'Completed',
  'Cancelled',
];

export function LiveRidesPage() {
  const { rides, captains, assignCaptainToRide, updateRideStatus } = useAdmin();
  const { confirmAction } = useNotifications();
  const [filter, setFilter] = useState<'All' | RideRecord['status']>('All');
  const [search, setSearch] = useState('');
  const [selectedCaptainByRide, setSelectedCaptainByRide] = useState<Record<string, string>>({});
  const [reassigningRideId, setReassigningRideId] = useState<string | null>(null);
  const [selectedRide, setSelectedRide] = useState<RideRecord | null>(null);

  const availableCaptains = captains.filter(
    (c) => c.kycStatus === 'Approved' && c.onlineStatus !== 'Offline'
  );

  const filteredRides = rides.filter((r) => {
    const matchesStatus = filter === 'All' || r.status === filter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.id.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      (r.captainName?.toLowerCase().includes(q) ?? false) ||
      r.pickup.toLowerCase().includes(q) ||
      r.drop.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const badgeClass = (status: RideRecord['status']) => {
    if (status === 'Completed') return 'badge badge-green';
    if (status === 'On Trip' || status === 'Captain Assigned') return 'badge badge-blue';
    if (status === 'Searching') return 'badge badge-yellow';
    return 'badge badge-red';
  };

  const handleAssign = (rideId: string, isReassignment = false) => {
    const chosen = selectedCaptainByRide[rideId] || availableCaptains[0]?.name;
    if (!chosen) return;
    assignCaptainToRide(rideId, chosen, isReassignment);
    setReassigningRideId(null);
  };

  const handleCancelRide = (ride: RideRecord) => {
    confirmAction({
      title: `Cancel Ride ${ride.id}?`,
      message: `Cancel ${ride.customerName}'s ${ride.vehicleType} booking (${ride.pickup} → ${ride.drop})?`,
      confirmLabel: 'Cancel Ride',
      tone: 'danger',
      onConfirm: () => updateRideStatus(ride.id, 'Cancelled'),
    });
  };

  return (
    <>
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Live Rides &amp; Manual Dispatch</h2>
            <p className="panel-subtitle">
              Monitor active PIN trips, Ultra Pass redemptions (Route / Distance), assign &amp; reassign
              online Captains.
            </p>
          </div>
          <input
            type="text"
            className="text-input"
            style={{ width: 260 }}
            placeholder="Search ride ID, customer, captain, pickup..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-bar">
          {STATUS_FILTERS.map((status) => (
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

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ride &amp; PIN</th>
                <th>Customer</th>
                <th>Pickup → Drop</th>
                <th>Vehicle &amp; Pass</th>
                <th>Captain Dispatch</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRides.map((ride) => {
                const canReassign =
                  ride.status === 'Captain Assigned' || ride.status === 'On Trip';
                const showAssignSelect =
                  ride.status === 'Searching' || reassigningRideId === ride.id;

                return (
                  <tr key={ride.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{ride.id}</div>
                      <div
                        style={{
                          fontSize: 12,
                          color: '#6b7280',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <KeyRound size={12} /> PIN: <strong>{ride.pin}</strong>
                      </div>
                      <div style={{ fontSize: 11, color: '#9ca3af' }}>{ride.createdAt}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ride.customerName}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{ride.zone} Zone</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13 }}>
                        <MapPin size={13} color="#16a34a" /> {ride.pickup}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 13,
                          marginTop: 3,
                        }}
                      >
                        <MapPin size={13} color="#dc2626" /> {ride.drop}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {ride.vehicleType} · ₹{ride.fare}
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>
                        {ride.paymentMode}
                        {ride.passApplied ? ' (Pass Applied)' : ''}
                      </div>
                    </td>
                    <td>
                      {showAssignSelect ? (
                        <div className="actions-row">
                          <select
                            className="select-input"
                            style={{ padding: '5px 8px', fontSize: 12, height: 32 }}
                            value={selectedCaptainByRide[ride.id] ?? availableCaptains[0]?.name ?? ''}
                            onChange={(e) =>
                              setSelectedCaptainByRide((prev) => ({
                                ...prev,
                                [ride.id]: e.target.value,
                              }))
                            }
                          >
                            {availableCaptains.map((cap) => (
                              <option key={cap.id} value={cap.name}>
                                {cap.name} ({cap.vehicleType})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAssign(ride.id, canReassign)}
                          >
                            <UserCheck size={13} /> {canReassign ? 'Reassign' : 'Assign'}
                          </button>
                          {reassigningRideId === ride.id && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReassigningRideId(null)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      ) : ride.captainName ? (
                        <div className="actions-row">
                          <span style={{ fontWeight: 600, color: '#1a1c1c' }}>
                            {ride.captainName}
                          </span>
                          {canReassign && (
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReassigningRideId(ride.id)}
                            >
                              <RefreshCw size={12} /> Reassign
                            </button>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#9ca3af' }}>Unassigned</span>
                      )}
                    </td>
                    <td>
                      <span className={badgeClass(ride.status)}>{ride.status}</span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setSelectedRide(ride)}
                        >
                          <Eye size={13} /> Details
                        </button>
                        {ride.status === 'Captain Assigned' && (
                          <button
                            type="button"
                            className="btn btn-dark btn-sm"
                            onClick={() => updateRideStatus(ride.id, 'On Trip')}
                          >
                            Start Trip
                          </button>
                        )}
                        {(ride.status === 'Captain Assigned' || ride.status === 'On Trip') && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => updateRideStatus(ride.id, 'Completed')}
                          >
                            <CheckCircle size={13} /> Complete
                          </button>
                        )}
                        {ride.status !== 'Completed' && ride.status !== 'Cancelled' && (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancelRide(ride)}
                          >
                            <XCircle size={13} /> Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRide && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Booking details">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="panel-title">Booking {selectedRide.id}</h3>
                <p className="panel-subtitle">
                  {selectedRide.createdAt} · {selectedRide.zone} Zone
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedRide(null)}
              >
                <X size={14} /> Close
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <div className="detail-label">Customer</div>
                <div className="detail-value">{selectedRide.customerName}</div>
              </div>
              <div>
                <div className="detail-label">Assigned Rider</div>
                <div className="detail-value">{selectedRide.captainName ?? 'Unassigned'}</div>
              </div>
              <div>
                <div className="detail-label">Pickup Location</div>
                <div className="detail-value">{selectedRide.pickup}</div>
              </div>
              <div>
                <div className="detail-label">Drop Location</div>
                <div className="detail-value">{selectedRide.drop}</div>
              </div>
              <div>
                <div className="detail-label">Fare &amp; Payment</div>
                <div className="detail-value">
                  ₹{selectedRide.fare} · {selectedRide.paymentMode}{' '}
                  {selectedRide.passApplied ? '(Ultra Pass)' : ''}
                </div>
              </div>
              <div>
                <div className="detail-label">PIN &amp; Status</div>
                <div className="detail-value">
                  PIN {selectedRide.pin} · {selectedRide.status}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
