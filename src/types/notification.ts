export type NotificationCategory =
  | 'customer_registration'
  | 'rider_registration'
  | 'rider_verification'
  | 'ride_booking'
  | 'ride_cancellation'
  | 'ride_completion'
  | 'rider_reassignment'
  | 'route_pass'
  | 'distance_pass'
  | 'payment_update'
  | 'system_alert';

export type NotificationSeverity = 'info' | 'success' | 'warning' | 'critical';

export interface AdminNotification {
  id: string;
  dedupeKey: string;
  category: NotificationCategory;
  title: string;
  message: string;
  targetRoute: string;
  targetEntityId?: string;
  severity: NotificationSeverity;
  read: boolean;
  createdAt: string;
  timestampMs: number;
  source: 'record' | 'action' | 'api';
}

export interface NotifyInput {
  dedupeKey: string;
  category: NotificationCategory;
  title: string;
  message: string;
  targetRoute: string;
  targetEntityId?: string;
  severity?: NotificationSeverity;
  showToast?: boolean;
  source?: 'record' | 'action' | 'api';
}

export interface ToastNotification {
  id: string;
  dedupeKey: string;
  category: NotificationCategory;
  title: string;
  message: string;
  targetRoute: string;
  severity: NotificationSeverity;
}

export interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void | Promise<void>;
}
