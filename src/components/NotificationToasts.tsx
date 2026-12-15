import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { NOTIFICATION_CATEGORY_META } from '../utils/notificationMeta';

export function NotificationToasts() {
  const { toasts, dismissToast, markAsRead } = useNotifications();
  const navigate = useNavigate();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container" aria-live="polite" aria-label="Live notifications">
      {toasts.map((toast) => {
        const meta = NOTIFICATION_CATEGORY_META[toast.category];
        const Icon = meta.icon;
        return (
          <div key={toast.id} className={`toast-card ${toast.severity}`}>
            <div className="notif-icon-box" style={{ background: meta.bg, color: meta.color }}>
              <Icon size={16} />
            </div>
            <div
              style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
              onClick={() => {
                markAsRead(toast.id);
                dismissToast(toast.id);
                navigate(toast.targetRoute);
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1a1c1c' }}>{toast.title}</div>
              <div style={{ fontSize: 12, color: '#4b5563', marginTop: 2, lineHeight: 1.4 }}>
                {toast.message}
              </div>
              <div style={{ fontSize: 11, color: '#6f5600', fontWeight: 600, marginTop: 4 }}>
                Open {meta.label} →
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              style={{
                border: 'none',
                background: 'transparent',
                color: '#6b7280',
                padding: 2,
              }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
