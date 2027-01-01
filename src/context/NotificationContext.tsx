import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { dashboardApiService } from '../services/dashboardApiService';
import type {
  AdminNotification,
  ConfirmDialogConfig,
  NotifyInput,
  ToastNotification,
} from '../types/notification';

interface NotificationContextValue {
  notifications: AdminNotification[];
  unreadCount: number;
  toasts: ToastNotification[];
  confirmDialog: ConfirmDialogConfig | null;
  backendConnected: boolean;
  realtimeConnected: boolean;
  notify: (input: NotifyInput) => void;
  seedFromRecords: (items: NotifyInput[]) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  dismissToast: (id: string) => void;
  confirmAction: (config: ConfirmDialogConfig) => void;
  closeConfirmDialog: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogConfig | null>(null);
  const seededRef = useRef(false);
  const recentToastKeysRef = useRef<Map<string, number>>(new Map());

  const pushToast = useCallback((toast: ToastNotification) => {
    const now = Date.now();
    const lastFired = recentToastKeysRef.current.get(toast.dedupeKey);
    // Deduplicate identical pop-ups within 4 seconds
    if (lastFired && now - lastFired < 4000) {
      return;
    }
    recentToastKeysRef.current.set(toast.dedupeKey, now);

    setToasts((prev) => {
      if (prev.some((t) => t.dedupeKey === toast.dedupeKey)) {
        return prev;
      }
      return [toast, ...prev].slice(0, 4);
    });

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 5500);
  }, []);

  const notify = useCallback(
    (input: NotifyInput) => {
      const id = `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const severity = input.severity ?? 'info';
      const item: AdminNotification = {
        id,
        dedupeKey: input.dedupeKey,
        category: input.category,
        title: input.title,
        message: input.message,
        targetRoute: input.targetRoute,
        targetEntityId: input.targetEntityId,
        severity,
        read: false,
        createdAt: 'Just now',
        timestampMs: Date.now(),
        source: input.source ?? 'action',
      };

      setNotifications((prev) => {
        if (prev.some((n) => n.dedupeKey === input.dedupeKey && !n.read)) {
          return prev;
        }
        return [item, ...prev];
      });

      if (input.showToast !== false) {
        pushToast({
          id,
          dedupeKey: input.dedupeKey,
          category: input.category,
          title: input.title,
          message: input.message,
          targetRoute: input.targetRoute,
          severity,
        });
      }
    },
    [pushToast]
  );

  const seedFromRecords = useCallback((items: NotifyInput[]) => {
    if (seededRef.current) return;
    seededRef.current = true;
    const now = Date.now();
    const initial: AdminNotification[] = items.map((item, idx) => ({
      id: `ntf-rec-${idx + 1}`,
      dedupeKey: item.dedupeKey,
      category: item.category,
      title: item.title,
      message: item.message,
      targetRoute: item.targetRoute,
      targetEntityId: item.targetEntityId,
      severity: item.severity ?? 'info',
      read: false,
      createdAt: 'From active records',
      timestampMs: now - idx * 60_000,
      source: 'record',
    }));
    setNotifications(initial);
  }, []);

  useEffect(() => {
    if (!session || !dashboardApiService.isBackendConfigured) return;

    let cancelled = false;
    void dashboardApiService.fetchNotifications(session.token).then((remoteItems) => {
      if (cancelled || !remoteItems) return;
      setNotifications(remoteItems);
    });

    const unsubscribe = dashboardApiService.subscribeRealtimeNotifications((incoming) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.dedupeKey === incoming.dedupeKey)) return prev;
        return [incoming, ...prev];
      });
      pushToast({
        id: incoming.id,
        dedupeKey: incoming.dedupeKey,
        category: incoming.category,
        title: incoming.title,
        message: incoming.message,
        targetRoute: incoming.targetRoute,
        severity: incoming.severity,
      });
    }, session.token);

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [session, pushToast]);

  const markAsRead = useCallback(
    (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      if (session && dashboardApiService.isBackendConfigured) {
        void dashboardApiService.markNotificationRead(id, session.token);
      }
    },
    [session]
  );

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (session && dashboardApiService.isBackendConfigured) {
      void dashboardApiService.markAllNotificationsRead(session.token);
    }
  }, [session]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirmAction = useCallback((config: ConfirmDialogConfig) => {
    setConfirmDialog(config);
  }, []);

  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toasts,
        confirmDialog,
        backendConnected: dashboardApiService.isBackendConfigured,
        realtimeConnected: dashboardApiService.isRealtimeConfigured,
        notify,
        seedFromRecords,
        markAsRead,
        markAllAsRead,
        dismissToast,
        confirmAction,
        closeConfirmDialog,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return ctx;
}
