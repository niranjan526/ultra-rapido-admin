import { AlertTriangle, X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

export function ConfirmDialog() {
  const { confirmDialog, closeConfirmDialog } = useNotifications();

  if (!confirmDialog) return null;

  const isDanger = confirmDialog.tone === 'danger';

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="modal-card modal-card-sm">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              className="kpi-icon-box"
              style={{
                background: isDanger ? '#fee2e2' : '#fff3c4',
                color: isDanger ? '#dc2626' : '#a16207',
              }}
            >
              <AlertTriangle size={18} />
            </div>
            <h3 id="confirm-dialog-title" className="panel-title">
              {confirmDialog.title}
            </h3>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={closeConfirmDialog}
            aria-label="Close confirmation dialog"
          >
            <X size={14} />
          </button>
        </div>

        <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.6 }}>
          {confirmDialog.message}
        </p>

        <div className="actions-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={closeConfirmDialog}>
            {confirmDialog.cancelLabel ?? 'Cancel'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isDanger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => {
              confirmDialog.onConfirm();
              closeConfirmDialog();
            }}
          >
            {confirmDialog.confirmLabel ?? 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
