import { useState } from 'react';
import { CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import type { SafetyTicket } from '../../types/admin';

const TICKET_FILTERS: Array<'All' | SafetyTicket['status']> = [
  'All',
  'Open',
  'Investigating',
  'Resolved',
];

export function SafetySupportPage() {
  const { safetyTickets, updateSafetyTicketStatus } = useAdmin();
  const [filter, setFilter] = useState<'All' | SafetyTicket['status']>('All');

  const filtered = safetyTickets.filter((t) => filter === 'All' || t.status === filter);

  const severityBadge = (severity: SafetyTicket['severity']) => {
    if (severity === 'SOS Critical') return 'badge badge-red';
    if (severity === 'High') return 'badge badge-yellow';
    return 'badge badge-blue';
  };

  const statusBadge = (status: SafetyTicket['status']) => {
    if (status === 'Resolved') return 'badge badge-green';
    if (status === 'Investigating') return 'badge badge-blue';
    return 'badge badge-red';
  };

  return (
    <div className="panel-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Safety, SOS &amp; Support</h2>
          <p className="panel-subtitle">Respond to live SOS triggers &amp; disputes</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#991b1b' }}>
          <ShieldAlert size={15} />
          <strong>
            {safetyTickets.filter((t) => t.severity === 'SOS Critical' && t.status !== 'Resolved').length}{' '}
            SOS active
          </strong>
        </div>
      </div>

      <div className="filter-bar">
        {TICKET_FILTERS.map((status) => (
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
        {filtered.map((ticket) => (
          <div key={ticket.id} className="mobile-item-card">
            <div className="mobile-item-top">
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{ticket.id}</div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>{ticket.createdAt}</div>
              </div>
              <div className="actions-row">
                <span className={severityBadge(ticket.severity)}>{ticket.severity}</span>
                <span className={statusBadge(ticket.status)}>{ticket.status}</span>
              </div>
            </div>

            <div style={{ fontSize: 12 }}>
              <strong>{ticket.reporterName}</strong> ({ticket.reporterRole}) · Ride{' '}
              <strong>{ticket.rideId}</strong>
            </div>

            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{ticket.category}</div>
              <div className="mobile-item-meta" style={{ marginTop: 2 }}>{ticket.description}</div>
            </div>

            {ticket.status !== 'Resolved' && (
              <div className="actions-row">
                {ticket.status === 'Open' && (
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    onClick={() => updateSafetyTicketStatus(ticket.id, 'Investigating')}
                  >
                    <Search size={13} /> Investigate
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => updateSafetyTicketStatus(ticket.id, 'Resolved')}
                >
                  <CheckCircle2 size={13} /> Mark Resolved
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
