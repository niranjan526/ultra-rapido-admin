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
          <h2 className="panel-title">Safety, SOS Alerts &amp; Support Escalations</h2>
          <p className="panel-subtitle">
            Respond to live SOS triggers, helmet violations, PIN mismatches, and Captain-Customer disputes.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#991b1b' }}>
          <ShieldAlert size={16} />
          <strong>
            {safetyTickets.filter((t) => t.severity === 'SOS Critical' && t.status !== 'Resolved').length}{' '}
            Critical SOS active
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

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Ticket &amp; Severity</th>
              <th>Reporter &amp; Ride</th>
              <th>Category &amp; Incident</th>
              <th>Status</th>
              <th>Resolution</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <div style={{ fontWeight: 700 }}>{ticket.id}</div>
                  <div style={{ marginTop: 4 }}>
                    <span className={severityBadge(ticket.severity)}>{ticket.severity}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>{ticket.createdAt}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{ticket.reporterName}</div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>
                    {ticket.reporterRole} · Ride <strong>{ticket.rideId}</strong>
                  </div>
                </td>
                <td style={{ maxWidth: 340 }}>
                  <div style={{ fontWeight: 600 }}>{ticket.category}</div>
                  <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2 }}>{ticket.description}</div>
                </td>
                <td>
                  <span className={statusBadge(ticket.status)}>{ticket.status}</span>
                </td>
                <td>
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
                    {ticket.status !== 'Resolved' && (
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        onClick={() => updateSafetyTicketStatus(ticket.id, 'Resolved')}
                      >
                        <CheckCircle2 size={13} /> Mark Resolved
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
  );
}
