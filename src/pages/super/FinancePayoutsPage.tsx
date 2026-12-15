import { useState } from 'react';
import { CheckCircle2, Eye, PauseCircle, Receipt, Wallet, X } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useNotifications } from '../../context/NotificationContext';
import type { PaymentTransaction, PayoutRequest } from '../../types/admin';

export function FinancePayoutsPage() {
  const { payouts, captains, rides, transactions, updatePayoutStatus } = useAdmin();
  const { confirmAction } = useNotifications();
  const [txnFilter, setTxnFilter] = useState<'All' | PaymentTransaction['status']>('All');
  const [selectedTxn, setSelectedTxn] = useState<PaymentTransaction | null>(null);

  const totalDisbursed = payouts
    .filter((p) => p.status === 'Processed')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = payouts
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);
  const driverPassCount = captains.filter((c) => c.driverPassActive).length;
  const completedFareVolume = rides
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + r.fare, 0);
  const refundTotal = transactions
    .filter((t) => t.kind === 'Refund' || t.status === 'Refunded')
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredTxns = transactions.filter(
    (t) => txnFilter === 'All' || t.status === txnFilter
  );

  const badgeForStatus = (status: string) => {
    if (status === 'Processed' || status === 'Completed') return 'badge badge-green';
    if (status === 'Pending') return 'badge badge-yellow';
    if (status === 'Refunded') return 'badge badge-blue';
    return 'badge badge-red';
  };

  const handlePayoutAction = (req: PayoutRequest, nextStatus: PayoutRequest['status']) => {
    confirmAction({
      title: `${nextStatus === 'Processed' ? 'Release' : 'Hold'} Payout ${req.id}?`,
      message:
        nextStatus === 'Processed'
          ? `Confirm UPI disbursement of ₹${req.amount.toLocaleString()} to ${req.captainName} (${req.upiId})?`
          : `Place payout request ${req.id} (₹${req.amount.toLocaleString()} for ${req.captainName}) on Hold?`,
      confirmLabel: nextStatus === 'Processed' ? 'Release UPI' : 'Hold Payout',
      tone: nextStatus === 'Held' ? 'danger' : 'primary',
      onConfirm: () => updatePayoutStatus(req.id, nextStatus),
    });
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Pending Payouts</span>
            <div className="kpi-icon-box" style={{ background: '#fff3c4', color: '#a16207', width: 28, height: 28 }}>
              <Wallet size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{pendingAmount.toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>Awaiting UPI sign-off</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Disbursed Today</span>
            <div className="kpi-icon-box" style={{ background: '#dcfce7', color: '#166534', width: 28, height: 28 }}>
              <CheckCircle2 size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{totalDisbursed.toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>Settled to Captain UPI</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>₹29 Driver Pass</span>
            <div className="kpi-icon-box" style={{ background: '#dbeafe', color: '#1e40af', width: 28, height: 28 }}>
              <Wallet size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{(driverPassCount * 29).toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>{driverPassCount} active captains</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span style={{ fontSize: 11, color: '#6b7280', fontWeight: 600 }}>Collections</span>
            <div className="kpi-icon-box" style={{ background: '#f3e8ff', color: '#6b21a8', width: 28, height: 28 }}>
              <Receipt size={15} />
            </div>
          </div>
          <div className="kpi-value">₹{completedFareVolume.toLocaleString()}</div>
          <div className="kpi-sub" style={{ fontSize: 11 }}>Refunds: ₹{refundTotal.toLocaleString()}</div>
        </div>
      </div>

      <div className="panel-card">
        <div>
          <h2 className="panel-title">Captain UPI Payout Queue</h2>
          <p className="panel-subtitle">Approve or hold instant Captain UPI withdrawals</p>
        </div>

        <div className="mobile-list">
          {payouts.map((req) => (
            <div key={req.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    {req.id} · {req.captainName}
                  </div>
                  <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#4b5563' }}>
                    {req.upiId}
                  </div>
                </div>
                <span className={badgeForStatus(req.status)}>{req.status}</span>
              </div>

              <div className="mobile-kv-row">
                <span>
                  {req.tripsCount} trips · {req.requestedAt}
                </span>
                <strong style={{ fontSize: 15 }}>₹{req.amount.toLocaleString()}</strong>
              </div>

              <div className="actions-row">
                {req.status !== 'Processed' && (
                  <button
                    type="button"
                    className="btn btn-success btn-sm"
                    onClick={() => handlePayoutAction(req, 'Processed')}
                  >
                    <CheckCircle2 size={13} /> Release UPI
                  </button>
                )}
                {req.status === 'Pending' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handlePayoutAction(req, 'Held')}
                  >
                    <PauseCircle size={13} /> Hold
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card">
        <div>
          <h2 className="panel-title">Payments, Transactions &amp; Refunds</h2>
          <p className="panel-subtitle">Customer payments, pass purchases, payouts &amp; refunds</p>
        </div>

        <div className="filter-bar">
          {(['All', 'Completed', 'Pending', 'Refunded', 'Held'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={`chip ${txnFilter === status ? 'active' : ''}`}
              onClick={() => setTxnFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="mobile-list">
          {filteredTxns.map((txn) => (
            <div key={txn.id} className="mobile-item-card">
              <div className="mobile-item-top">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    {txn.id} · {txn.kind}
                  </div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>
                    {txn.partyName} · Ref: {txn.referenceId}
                  </div>
                </div>
                <span className={badgeForStatus(txn.status)}>{txn.status}</span>
              </div>

              <div className="mobile-kv-row">
                <span>
                  {txn.mode} · {txn.timestamp}
                </span>
                <strong style={{ fontSize: 14 }}>₹{txn.amount.toLocaleString()}</strong>
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSelectedTxn(txn)}
                >
                  <Eye size={13} /> View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedTxn && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Transaction details">
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="panel-title">Transaction {selectedTxn.id}</h3>
                <p className="panel-subtitle">{selectedTxn.timestamp}</p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedTxn(null)}
              >
                <X size={14} /> Close
              </button>
            </div>

            <div className="detail-grid">
              <div>
                <div className="detail-label">Category</div>
                <div className="detail-value">{selectedTxn.kind}</div>
              </div>
              <div>
                <div className="detail-label">Reference</div>
                <div className="detail-value">{selectedTxn.referenceId}</div>
              </div>
              <div>
                <div className="detail-label">Party</div>
                <div className="detail-value">{selectedTxn.partyName}</div>
              </div>
              <div>
                <div className="detail-label">Amount &amp; Mode</div>
                <div className="detail-value">
                  ₹{selectedTxn.amount.toLocaleString()} ({selectedTxn.mode})
                </div>
              </div>
              <div>
                <div className="detail-label">Status</div>
                <div className="detail-value">{selectedTxn.status}</div>
              </div>
              {selectedTxn.refundReason && (
                <div>
                  <div className="detail-label">Refund Note</div>
                  <div className="detail-value">{selectedTxn.refundReason}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
