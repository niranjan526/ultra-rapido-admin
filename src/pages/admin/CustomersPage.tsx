import { useState } from 'react';
import { Eye, Flag, Ticket, Wallet, X } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import type { CustomerRecord } from '../../types/admin';

export function CustomersPage() {
  const { customers, rides, creditCustomerWallet, toggleCustomerFlag } = useAdmin();
  const { confirmAction } = useNotifications();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | CustomerRecord['status']>('All');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  const filtered = customers.filter((c) => {
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.zone.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleToggleFlag = (cust: CustomerRecord) => {
    const flagging = cust.status === 'Active';
    confirmAction({
      title: flagging ? `Flag ${cust.name}?` : `Restore ${cust.name}?`,
      message: flagging
        ? `Flagging ${cust.name} marks the customer account for review in support operations.`
        : `Restore ${cust.name} back to Active customer status?`,
      confirmLabel: flagging ? 'Flag Customer' : 'Restore Active',
      tone: flagging ? 'danger' : 'primary',
      onConfirm: () => toggleCustomerFlag(cust.id),
    });
  };

  const customerRides = selectedCustomer
    ? rides.filter((r) => r.customerName === selectedCustomer.name)
    : [];

  return (
    <>
      <div className="panel-card">
        <div>
          <h2 className="panel-title">Customers, Passes &amp; Wallets</h2>
          <p className="panel-subtitle">
            View profiles, booking history, Ultra Pass status, and wallet credits.
          </p>
        </div>

        <input
          type="text"
          className="text-input mobile-search-input"
          placeholder="Search name, phone, email, zone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="filter-bar">
          {(['All', 'Active', 'Flagged'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`chip ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="mobile-list">
          {filtered.map((cust) => (
            <div key={cust.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{cust.name}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{cust.phone}</div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>{cust.email}</div>
                </div>
                <span className={`badge ${cust.status === 'Active' ? 'badge-green' : 'badge-red'}`}>
                  {cust.status}
                </span>
              </div>

              <div className="mobile-kv-row">
                <span>
                  {cust.zone} · {cust.totalRides} rides
                </span>
                <strong style={{ fontSize: 14 }}>Wallet ₹{cust.walletBalance}</strong>
              </div>

              <div>
                {cust.activePass ? (
                  <span className="badge badge-blue" style={{ gap: 4 }}>
                    <Ticket size={11} /> {cust.activePass}
                  </span>
                ) : (
                  <span className="badge badge-gray">Pay-per-ride</span>
                )}
              </div>

              <div className="actions-row">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSelectedCustomer(cust)}
                >
                  <Eye size={13} /> Details
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => creditCustomerWallet(cust.id, 50)}
                >
                  <Wallet size={13} /> +₹50 Credit
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${cust.status === 'Active' ? 'btn-outline' : 'btn-success'}`}
                  onClick={() => handleToggleFlag(cust)}
                >
                  <Flag size={13} /> {cust.status === 'Active' ? 'Flag' : 'Unflag'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedCustomer && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Customer details">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="panel-title">{selectedCustomer.name}</h3>
                <p className="panel-subtitle">
                  {selectedCustomer.phone} · {selectedCustomer.email}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedCustomer(null)}
              >
                <X size={14} /> Close
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <div className="detail-label">Account Status</div>
                <div className="detail-value">{selectedCustomer.status}</div>
              </div>
              <div>
                <div className="detail-label">City Zone</div>
                <div className="detail-value">{selectedCustomer.zone}</div>
              </div>
              <div>
                <div className="detail-label">Ultra Wallet</div>
                <div className="detail-value">₹{selectedCustomer.walletBalance}</div>
              </div>
              <div>
                <div className="detail-label">Active Pass</div>
                <div className="detail-value">{selectedCustomer.activePass ?? 'None'}</div>
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                Customer Booking History ({customerRides.length})
              </h4>
              {customerRides.length === 0 ? (
                <div style={{ fontSize: 12, color: '#6b7280' }}>No bookings found in current state.</div>
              ) : (
                <div className="mobile-list">
                  {customerRides.map((r) => (
                    <div key={r.id} className="mobile-item-card">
                      <div className="mobile-item-top">
                        <strong style={{ fontSize: 12 }}>
                          {r.id} · ₹{r.fare} ({r.paymentMode})
                        </strong>
                        <span className="badge badge-gray">{r.status}</span>
                      </div>
                      <div className="mobile-item-meta">
                        {r.pickup} → {r.drop}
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
