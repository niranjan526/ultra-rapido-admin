import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AdminUserAccount,
  CaptainAccountStatus,
  CaptainNonSuspendedStatus,
  CaptainRecord,
  CaptainSuspensionEntry,
  PortalSession,
} from '../types/admin';
import type { AdminNotification } from '../types/notification';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const WS_URL = process.env.EXPO_PUBLIC_WS_URL;
const CAPTAINS_STORAGE_KEY = 'ultra_rapido_captains_v1';

export const INITIAL_CAPTAINS: CaptainRecord[] = [
  {
    id: 'cap-1',
    name: 'G Lalith Sarwan',
    phone: '+91 98480 33445',
    vehicleType: 'Auto',
    vehicleNumber: 'AP30AS9667',
    model: 'Bajaj RE Compact',
    rating: 4.6,
    onlineStatus: 'On Trip',
    kycStatus: 'Approved',
    fixedPassRoute: 'R-01',
    fixedPassCustomer: 'T Prasanth',
    driverPassActive: true,
    todayEarnings: 1420,
    walletBalance: 2480,
    zone: 'Hyderabad',
    documents: {
      aadhaar: true,
      drivingLicense: true,
      profilePhoto: true,
      selfieWithId: true,
      rcValid: true,
      insuranceValid: true,
    },
  },
  {
    id: 'cap-2',
    name: 'Rahul Sharma',
    phone: '+91 98765 43210',
    vehicleType: 'Bike',
    vehicleNumber: 'AP 09 AB 1234',
    model: 'Honda Activa',
    rating: 4.8,
    onlineStatus: 'Online',
    kycStatus: 'Approved',
    fixedPassRoute: 'R-02',
    fixedPassCustomer: 'Ananya Rao',
    driverPassActive: true,
    todayEarnings: 1240,
    walletBalance: 1960,
    zone: 'Hyderabad',
    documents: {
      aadhaar: true,
      drivingLicense: true,
      profilePhoto: true,
      selfieWithId: true,
      rcValid: true,
      insuranceValid: true,
    },
  },
  {
    id: 'cap-3',
    name: 'Suresh Kumar',
    phone: '+91 99887 66554',
    vehicleType: 'Maxi Cab',
    vehicleNumber: 'TS 08 CD 4521',
    model: 'Maruti Ertiga',
    rating: 4.7,
    onlineStatus: 'Offline',
    kycStatus: 'Pending',
    driverPassActive: false,
    todayEarnings: 0,
    walletBalance: 540,
    zone: 'Hyderabad',
    documents: {
      aadhaar: true,
      drivingLicense: true,
      profilePhoto: true,
      selfieWithId: true,
      rcValid: true,
      insuranceValid: false,
    },
  },
  {
    id: 'cap-4',
    name: 'Vikram Raju',
    phone: '+91 91234 55678',
    vehicleType: 'Travels Van',
    vehicleNumber: 'AP 31 XY 9001',
    model: 'Force Traveller',
    rating: 4.5,
    onlineStatus: 'Offline',
    kycStatus: 'Pending',
    driverPassActive: false,
    todayEarnings: 0,
    walletBalance: 320,
    zone: 'Visakhapatnam',
    documents: {
      aadhaar: true,
      drivingLicense: true,
      profilePhoto: true,
      selfieWithId: false,
      rcValid: true,
      insuranceValid: true,
    },
  },
];

export interface CaptainActionResult {
  ok: boolean;
  message: string;
  captain?: CaptainRecord;
  captains?: CaptainRecord[];
}

function normalizeStatusValue(raw: unknown): CaptainAccountStatus | undefined {
  if (typeof raw !== 'string') return undefined;
  const val = raw.trim().toLowerCase();
  if (val === 'approved') return 'Approved';
  if (val === 'pending') return 'Pending';
  if (val === 'rejected') return 'Rejected';
  if (val === 'suspended') return 'Suspended';
  return undefined;
}

function normalizePreviousStatusValue(raw: unknown): CaptainNonSuspendedStatus | undefined {
  const normalized = normalizeStatusValue(raw);
  if (normalized === 'Approved' || normalized === 'Pending' || normalized === 'Rejected') {
    return normalized;
  }
  return undefined;
}

function normalizeCaptainRecord(raw: Record<string, unknown>): CaptainRecord {
  const base = raw as unknown as CaptainRecord & {
    accountStatus?: string;
    status?: string;
    previousStatus?: string;
  };
  const resolvedStatus =
    normalizeStatusValue(base.accountStatus) ??
    normalizeStatusValue(base.kycStatus) ??
    normalizeStatusValue(base.status) ??
    'Pending';
  const resolvedPrevious =
    normalizePreviousStatusValue(base.previousKycStatus) ??
    normalizePreviousStatusValue(base.previousStatus);

  return {
    ...base,
    kycStatus: resolvedStatus,
    previousKycStatus: resolvedStatus === 'Suspended' ? resolvedPrevious : undefined,
    suspensionHistory: Array.isArray(base.suspensionHistory) ? base.suspensionHistory : undefined,
  };
}

function extractCaptainsArray(payload: unknown): CaptainRecord[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object'
    ? (payload as { data?: unknown[]; riders?: unknown[]; captains?: unknown[] }).data ??
      (payload as { riders?: unknown[] }).riders ??
      (payload as { captains?: unknown[] }).captains ??
      []
    : [];
  return rawList.map((item) => normalizeCaptainRecord(item as Record<string, unknown>));
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const json = (await res.json()) as { message?: string; error?: string };
    return json.message || json.error || fallback;
  } catch {
    return fallback;
  }
}

async function loadStoredCaptains(fallback?: CaptainRecord[]): Promise<CaptainRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(CAPTAINS_STORAGE_KEY);
    if (!raw) {
      const seed = fallback && fallback.length > 0 ? fallback : INITIAL_CAPTAINS;
      await AsyncStorage.setItem(CAPTAINS_STORAGE_KEY, JSON.stringify(seed));
      return seed.map((c) => normalizeCaptainRecord(c as unknown as Record<string, unknown>));
    }
    const parsed = JSON.parse(raw) as unknown[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((c) => normalizeCaptainRecord(c as Record<string, unknown>));
    }
  } catch {
    // Fall back to seed data if storage is unavailable
  }
  const seed = fallback && fallback.length > 0 ? fallback : INITIAL_CAPTAINS;
  return seed.map((c) => normalizeCaptainRecord(c as unknown as Record<string, unknown>));
}

async function saveStoredCaptains(captains: CaptainRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CAPTAINS_STORAGE_KEY, JSON.stringify(captains));
  } catch {
    // Ignore storage write errors
  }
}

export function canAdminManageCaptainSuspension(
  session: PortalSession | null,
  adminUsers: AdminUserAccount[] = []
): boolean {
  if (!session) return false;
  if (session.role !== 'ADMIN' && session.role !== 'SUPER_ADMIN') return false;

  const directoryEntry = adminUsers.find(
    (a) => a.email.toLowerCase() === session.email.toLowerCase()
  );
  if (directoryEntry) {
    if (directoryEntry.status === 'Suspended') return false;
    if (
      session.role !== 'SUPER_ADMIN' &&
      directoryEntry.permissions.length > 0 &&
      !directoryEntry.permissions.some((p) =>
        ['KYC', 'Captain KYC', 'All Permissions'].includes(p)
      )
    ) {
      return false;
    }
  }

  return true;
}

export const REQUIRED_BACKEND_ENDPOINTS = [
  'GET /api/admin/overview',
  'GET /api/admin/customers & PATCH /api/admin/customers/:id/status',
  'GET /api/admin/riders & PATCH /api/admin/riders/:id/kyc & PATCH /api/admin/riders/:id/suspend & PATCH /api/admin/riders/:id/unsuspend',
  'GET /api/admin/rides & PATCH /api/admin/rides/:id/assign & PATCH /api/admin/rides/:id/dispute',
  'GET/POST /admin/pass-plans/ & PATCH /admin/pass-plans/{id}/',
  'GET/POST /admin/pass-routes/ & PATCH /admin/pass-routes/{id}/',
  'GET /admin/pass-subscribers/ & POST /admin/pass-subscribers/{id}/extend/ & POST /admin/pass-subscribers/{id}/refund/',
  'GET /admin/pass-reports/ & PATCH /api/admin/fares',
  'GET /api/admin/payments & GET /api/admin/payouts & POST /api/admin/refunds',
  'GET /api/admin/notifications & PATCH /api/admin/notifications/:id/read & PATCH /api/admin/notifications/read-all',
  'WS /ws/admin/notifications (real-time push events & pass 30s countdown events)',
] as const;

export function canAdminAccessModule(
  session: PortalSession | null,
  moduleKey:
    | 'dashboard'
    | 'customers'
    | 'captains'
    | 'rides'
    | 'passes'
    | 'fares'
    | 'payments'
    | 'safety',
  adminUsers: AdminUserAccount[] = []
): boolean {
  if (!session) return false;
  if (session.role === 'SUPER_ADMIN') return true;
  if (session.role !== 'ADMIN') return false;

  const entry = adminUsers.find((a) => a.email.toLowerCase() === session.email.toLowerCase());
  if (!entry) return true;
  if (entry.status === 'Suspended') return false;

  // Enforce module access when scoped permissions are present
  const perms = entry.permissions.map((p) => p.toLowerCase());
  if (perms.includes('all permissions')) return true;

  if (moduleKey === 'dashboard') return true;
  if (moduleKey === 'fares') {
    return perms.some((p) => ['kyc', 'rides', 'live rides', 'fares', 'pass config'].includes(p));
  }
  if (moduleKey === 'payments') {
    return perms.some((p) =>
      ['finance', 'payouts', 'payments', 'payout release', 'rides', 'kyc'].includes(p)
    );
  }
  if (moduleKey === 'safety') {
    return perms.some((p) => ['safety', 'support', 'sos escalation', 'kyc', 'rides'].includes(p));
  }
  return true;
}

export const dashboardApiService = {
  isBackendConfigured: Boolean(API_BASE_URL),
  isRealtimeConfigured: Boolean(WS_URL),

  async fetchCaptains(token?: string, fallback?: CaptainRecord[]): Promise<CaptainRecord[]> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/admin/riders`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        throw new Error(await readErrorMessage(res, 'Failed to load captain records from backend.'));
      }
      const json = (await res.json()) as unknown;
      return extractCaptainsArray(json);
    }

    return loadStoredCaptains(fallback);
  },

  async updateCaptainKyc(
    captainId: string,
    status: CaptainNonSuspendedStatus,
    params: {
      actor: PortalSession | null;
      adminUsers?: AdminUserAccount[];
      fallbackCaptains?: CaptainRecord[];
    }
  ): Promise<CaptainActionResult> {
    if (!canAdminManageCaptainSuspension(params.actor, params.adminUsers)) {
      return {
        ok: false,
        message: 'Unauthorized: Active administrator permissions are required to update captain KYC.',
      };
    }

    if (API_BASE_URL) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/riders/${captainId}/kyc`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(params.actor?.token ? { Authorization: `Bearer ${params.actor.token}` } : {}),
          },
          body: JSON.stringify({ status }),
        });
        if (!res.ok) {
          return {
            ok: false,
            message: await readErrorMessage(res, 'Backend failed to update captain KYC status.'),
          };
        }
        const refreshed = await this.fetchCaptains(params.actor?.token);
        const updated = refreshed.find((c) => c.id === captainId);
        return {
          ok: true,
          message: `Captain KYC status updated to ${status}.`,
          captain: updated,
          captains: refreshed,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Network error updating captain KYC.',
        };
      }
    }

    const current = await loadStoredCaptains(params.fallbackCaptains);
    const target = current.find((c) => c.id === captainId);
    if (!target) {
      return { ok: false, message: 'Captain record not found.' };
    }
    if (target.kycStatus === 'Suspended') {
      return {
        ok: false,
        message: 'Captain is suspended. Use Remove Suspension to restore their previous status.',
      };
    }

    const updatedList = current.map((c) =>
      c.id === captainId ? { ...c, kycStatus: status, previousKycStatus: undefined } : c
    );
    await saveStoredCaptains(updatedList);
    const refreshed = await loadStoredCaptains();
    const updated = refreshed.find((c) => c.id === captainId);
    return {
      ok: true,
      message: `${target.name} verification marked as ${status}.`,
      captain: updated,
      captains: refreshed,
    };
  },

  async suspendCaptain(
    captainId: string,
    params: {
      actor: PortalSession | null;
      adminUsers?: AdminUserAccount[];
      fallbackCaptains?: CaptainRecord[];
    }
  ): Promise<CaptainActionResult> {
    if (!canAdminManageCaptainSuspension(params.actor, params.adminUsers) || !params.actor) {
      return {
        ok: false,
        message: 'Unauthorized: You do not have permission to suspend this captain.',
      };
    }

    if (API_BASE_URL) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/riders/${captainId}/suspend`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(params.actor.token ? { Authorization: `Bearer ${params.actor.token}` } : {}),
          },
          body: JSON.stringify({
            actorId: params.actor.id,
            actorName: params.actor.name,
            actorRole: params.actor.role,
          }),
        });
        if (!res.ok) {
          return {
            ok: false,
            message: await readErrorMessage(res, 'Failed to suspend captain on backend.'),
          };
        }
        const payload = (await res.json().catch(() => ({}))) as {
          message?: string;
          data?: Record<string, unknown>;
        };
        const refreshed = await this.fetchCaptains(params.actor.token);
        const updated =
          refreshed.find((c) => c.id === captainId) ??
          (payload.data ? normalizeCaptainRecord(payload.data) : undefined);
        return {
          ok: true,
          message: payload.message || 'Captain suspended successfully.',
          captain: updated,
          captains: refreshed,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Network error suspending captain.',
        };
      }
    }

    const current = await loadStoredCaptains(params.fallbackCaptains);
    const target = current.find((c) => c.id === captainId);
    if (!target) {
      return { ok: false, message: 'Captain record not found.' };
    }
    if (target.kycStatus === 'Suspended') {
      return { ok: false, message: 'Captain account is already suspended.' };
    }

    const previousStatus: CaptainNonSuspendedStatus = target.kycStatus;
    const nowIso = new Date().toISOString();
    const entry: CaptainSuspensionEntry = {
      id: `susp-${Date.now()}`,
      action: 'Suspended',
      previousStatus,
      resultingStatus: 'Suspended',
      actorName: params.actor.name,
      actorRole: params.actor.role,
      timestamp: nowIso,
    };

    const updatedList = current.map((c) =>
      c.id === captainId
        ? {
            ...c,
            kycStatus: 'Suspended' as const,
            previousKycStatus: previousStatus,
            suspendedAt: nowIso,
            suspendedBy: params.actor?.name,
            suspensionHistory: [entry, ...(c.suspensionHistory ?? [])],
          }
        : c
    );
    await saveStoredCaptains(updatedList);
    const refreshed = await loadStoredCaptains();
    const updated = refreshed.find((c) => c.id === captainId);

    return {
      ok: true,
      message: `${target.name}'s account has been suspended.`,
      captain: updated,
      captains: refreshed,
    };
  },

  async unsuspendCaptain(
    captainId: string,
    params: {
      actor: PortalSession | null;
      adminUsers?: AdminUserAccount[];
      fallbackCaptains?: CaptainRecord[];
    }
  ): Promise<CaptainActionResult> {
    if (!canAdminManageCaptainSuspension(params.actor, params.adminUsers) || !params.actor) {
      return {
        ok: false,
        message: 'Unauthorized: You do not have permission to restore this captain.',
      };
    }

    if (API_BASE_URL) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/admin/riders/${captainId}/unsuspend`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(params.actor.token ? { Authorization: `Bearer ${params.actor.token}` } : {}),
          },
          body: JSON.stringify({
            actorId: params.actor.id,
            actorName: params.actor.name,
            actorRole: params.actor.role,
          }),
        });
        if (!res.ok) {
          return {
            ok: false,
            message: await readErrorMessage(res, 'Failed to remove suspension on backend.'),
          };
        }
        const payload = (await res.json().catch(() => ({}))) as {
          message?: string;
          data?: Record<string, unknown>;
        };
        const refreshed = await this.fetchCaptains(params.actor.token);
        const updated =
          refreshed.find((c) => c.id === captainId) ??
          (payload.data ? normalizeCaptainRecord(payload.data) : undefined);
        return {
          ok: true,
          message: payload.message || 'Captain suspension removed successfully.',
          captain: updated,
          captains: refreshed,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Network error removing suspension.',
        };
      }
    }

    const current = await loadStoredCaptains(params.fallbackCaptains);
    const target = current.find((c) => c.id === captainId);
    if (!target) {
      return { ok: false, message: 'Captain record not found.' };
    }
    if (target.kycStatus !== 'Suspended') {
      return { ok: false, message: 'Captain account is not currently suspended.' };
    }

    // Restore the captain's prior valid account status; never auto-approve if prior status is missing.
    const restoredStatus: CaptainNonSuspendedStatus = target.previousKycStatus ?? 'Pending';
    const nowIso = new Date().toISOString();
    const entry: CaptainSuspensionEntry = {
      id: `unsusp-${Date.now()}`,
      action: 'Suspension Removed',
      previousStatus: restoredStatus,
      resultingStatus: restoredStatus,
      actorName: params.actor.name,
      actorRole: params.actor.role,
      timestamp: nowIso,
    };

    const updatedList = current.map((c) =>
      c.id === captainId
        ? {
            ...c,
            kycStatus: restoredStatus,
            previousKycStatus: undefined,
            suspendedAt: undefined,
            suspendedBy: undefined,
            suspensionHistory: [entry, ...(c.suspensionHistory ?? [])],
          }
        : c
    );
    await saveStoredCaptains(updatedList);
    const refreshed = await loadStoredCaptains();
    const updated = refreshed.find((c) => c.id === captainId);

    return {
      ok: true,
      message: `Suspension removed. ${target.name} restored to ${restoredStatus}.`,
      captain: updated,
      captains: refreshed,
    };
  },

  async mutatePassEndpoint(
    endpoint: string,
    method: 'POST' | 'PATCH',
    body: Record<string, unknown>,
    token?: string
  ): Promise<{ ok: boolean; message?: string }> {
    if (!API_BASE_URL) {
      return { ok: true };
    }
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        return {
          ok: false,
          message: await readErrorMessage(res, `Backend error calling ${endpoint}`),
        };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : `Network error calling ${endpoint}`,
      };
    }
  },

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
