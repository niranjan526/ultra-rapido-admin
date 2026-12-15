import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Bell, Check, CheckCheck, Info } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { NOTIFICATION_CATEGORY_META } from '../utils/notificationMeta';
import type { NotificationCategory } from '../types/notification';

const CATEGORY_OPTIONS: Array<{ value: 'All' | NotificationCategory; label: string }> = [
  { value: 'All', label: 'All Categories' },
  { value: 'customer_registration', label: 'Customer Registration' },
  { value: 'rider_registration', label: 'Rider Registration' },
  { value: 'rider_verification', label: 'Rider Verification' },
  { value: 'ride_booking', label: 'Ride Bookings' },
  { value: 'ride_cancellation', label: 'Ride Cancellations' },
  { value: 'ride_completion', label: 'Ride Completions' },
  { value: 'rider_reassignment', label: 'Rider Reassignment' },
  { value: 'route_pass', label: 'Route Pass' },
  { value: 'distance_pass', label: 'Distance Pass' },
  { value: 'payment_update', label: 'Payments & Payouts' },
  { value: 'system_alert', label: 'System Alerts' },
];

export function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    backendConnected,
    realtimeConnected,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const navigate = useNavigate();

  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | NotificationCategory>('All');
  const [search, setSearch] = useState('');

  const filtered = notifications.filter((n) => {
    const matchesRead =
      readFilter === 'all' || (readFilter === 'unread' ? !n.read : n.read);
    const matchesCat = categoryFilter === 'All' || n.category === categoryFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q);
    return matchesRead && matchesCat && matchesQuery;
  });

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="backend-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
          <Info size={15} />
          Notification Feed Status:{' '}
          {backendConnected ? 'Connected to REST API' : 'Derived from active portal records & live admin actions'}
          {' · '}
          {realtimeConnected ? 'WebSocket Live' : 'WebSocket not configured (VITE_WS_URL)'}
        </div>
        <div style={{ marginTop: 4 }}>
          Alerts shown here come strictly from real operational records (open SOS tickets, pending KYC,
          unassigned bookings, queued payouts) and actions triggered in this session.
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Notifications &amp; Event Alerts</h2>
            <p className="panel-subtitle">
              {unreadCount} unread of {notifications.length} total notifications across rides, KYC,
              passes, payments, and SOS alerts.
            </p>
          </div>
          <div className="actions-row">
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => markAllAsRead()}
              >
                <CheckCheck size={14} /> Mark All as Read
              </button>
            )}
          </div>
        </div>

        <div className="panel-header" style={{ gap: 10 }}>
          <div className="filter-bar">
            {(['all', 'unread', 'read'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={`chip ${readFilter === tab ? 'active' : ''}`}
                onClick={() => setReadFilter(tab)}
              >
                {tab === 'all'
                  ? `All (${notifications.length})`
                  : tab === 'unread'
                  ? `Unread (${unreadCount})`
                  : `Read (${notifications.length - unreadCount})`}
              </button>
            ))}
          </div>

          <div className="actions-row">
            <select
              className="select-input"
              style={{ height: 38, fontSize: 12 }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | NotificationCategory)}
              aria-label="Filter by notification category"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="text-input"
              style={{ height: 38, width: 220 }}
              placeholder="Search alerts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '32px 12px', textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
            <Bell size={24} style={{ marginBottom: 8, opacity: 0.5 }} />
            <div>No notifications match the current filters.</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {filtered.map((item) => {
              const meta = NOTIFICATION_CATEGORY_META[item.category];
              const Icon = meta.icon;
              return (
                <div key={item.id} className={`notif-page-card ${item.read ? '' : 'unread'}`}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                    <div className="notif-icon-box" style={{ background: meta.bg, color: meta.color }}>
                      <Icon size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        {!item.read && <span className="notif-unread-dot" style={{ marginTop: 0 }} />}
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</span>
                        <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>
                        <span style={{ fontSize: 11, color: '#9ca3af' }}>{item.createdAt}</span>
                      </div>
                      <div style={{ fontSize: 13, color: '#4b5563', marginTop: 4 }}>
                        {item.message}
                      </div>
                    </div>
                  </div>

                  <div className="actions-row">
                    {!item.read && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => markAsRead(item.id)}
                      >
                        <Check size={13} /> Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-dark btn-sm"
                      onClick={() => {
                        markAsRead(item.id);
                        navigate(item.targetRoute);
                      }}
                    >
                      Open <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
