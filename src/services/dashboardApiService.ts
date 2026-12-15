import type { AdminNotification } from '../types/notification';

const env =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    : undefined;

const API_BASE_URL = env?.VITE_API_BASE_URL;
const WS_URL = env?.VITE_WS_URL;

export const REQUIRED_BACKEND_ENDPOINTS = [
  'GET /api/admin/overview',
  'GET /api/admin/customers & GET /api/admin/customers/:id/rides',
  'GET /api/admin/riders & PATCH /api/admin/riders/:id/kyc',
  'GET /api/admin/rides & PATCH /api/admin/rides/:id/assign',
  'GET /api/admin/passes/route & GET /api/admin/passes/distance & GET /api/admin/passes/usage',
  'GET /api/admin/payments & GET /api/admin/payouts & POST /api/admin/refunds',
  'GET /api/admin/notifications & PATCH /api/admin/notifications/:id/read & PATCH /api/admin/notifications/read-all',
  'WS /ws/admin/notifications (real-time push events)',
] as const;

export const dashboardApiService = {
  isBackendConfigured: Boolean(API_BASE_URL),
  isRealtimeConfigured: Boolean(WS_URL),

  async fetchNotifications(token?: string): Promise<AdminNotification[] | null> {
    if (!API_BASE_URL) return null;
    const res = await fetch(`${API_BASE_URL}/api/admin/notifications`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as AdminNotification[];
  },

  async markNotificationRead(id: string, token?: string): Promise<void> {
    if (!API_BASE_URL) return;
    await fetch(`${API_BASE_URL}/api/admin/notifications/${id}/read`, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  },

  async markAllNotificationsRead(token?: string): Promise<void> {
    if (!API_BASE_URL) return;
    await fetch(`${API_BASE_URL}/api/admin/notifications/read-all`, {
      method: 'PATCH',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  },

  subscribeRealtimeNotifications(
    onNotification: (item: AdminNotification) => void
  ): () => void {
    if (!WS_URL || typeof WebSocket === 'undefined') {
      return () => {};
    }
    const socket = new WebSocket(WS_URL);
    socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as AdminNotification;
        if (parsed?.id && parsed?.category) {
          onNotification(parsed);
        }
      } catch {
        // Ignore malformed payloads
      }
    };
    return () => {
      socket.close();
    };
  },
};
