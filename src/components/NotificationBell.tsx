import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { NOTIFICATION_CATEGORY_META } from '../utils/notificationMeta';

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const recent = notifications.slice(0, 6);

  return (
    <div className="notif-bell-wrap" ref={containerRef}>
      <button
        type="button"
        className="notif-bell-btn"
        aria-label={`Notifications (${unreadCount} unread)`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="notif-count-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notif-popover" role="region" aria-label="Notifications panel">
          <div className="notif-popover-header">
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Admin Notifications</div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>
                {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
              </div>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => markAllAsRead()}
              >
                <CheckCheck size={13} /> Mark all read
              </button>
            )}
          </div>

          <div className="notif-popover-list">
            {recent.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: '#6b7280' }}>
                No notifications yet.
              </div>
            ) : (
              recent.map((item) => {
                const meta = NOTIFICATION_CATEGORY_META[item.category];
                const Icon = meta.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`notif-item ${item.read ? '' : 'unread'}`}
                    onClick={() => {
                      markAsRead(item.id);
                      setOpen(false);
                      navigate(item.targetRoute);
                    }}
                  >
                    <div className="notif-icon-box" style={{ background: meta.bg, color: meta.color }}>
                      <Icon size={15} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#1a1c1c' }}>
                          {item.title}
                        </span>
                        <span style={{ fontSize: 10, color: '#9ca3af', whiteSpace: 'nowrap' }}>
                          {item.createdAt}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2, lineHeight: 1.4 }}>
                        {item.message}
                      </div>
                    </div>
                    {!item.read && <span className="notif-unread-dot" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="notif-popover-footer">
            <span style={{ fontSize: 11, color: '#6b7280' }}>
              Click an alert to open module
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
            >
              View All
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
