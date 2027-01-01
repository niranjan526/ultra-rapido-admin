import AsyncStorage from '@react-native-async-storage/async-storage';
import { io } from 'socket.io-client';
import type {
  AdminSubRole,
  AdminUserAccount,
  AuditLogEntry,
  CaptainAccountStatus,
  CaptainNonSuspendedStatus,
  CaptainRecord,
  CaptainSuspensionEntry,
  CityConfig,
  CommissionRule,
  CustomerRecord,
  GlobalPolicySettings,
  PassPlanConfig,
  PassRequestMonitorItem,
  PassRouteConfig,
  PassUsageRecord,
  PaymentTransaction,
  PayoutRequest,
  PlatformFeatureFlags,
  PortalRole,
  PortalSession,
  PromoCode,
  PurchasedDistancePass,
  PurchasedRoutePass,
  RateCardConfig,
  RideRecord,
  RoleDefinition,
  SafetyTicket,
  SecurityEvent,
  ServiceHealthItem,
  SubstituteDriverEvent,
  VehicleCategory,
} from '../types/admin';
import type { AdminNotification } from '../types/notification';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
const WS_URL = process.env.EXPO_PUBLIC_WS_URL;
const SOCKET_BASE_URL = WS_URL || API_BASE_URL;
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
  'GET /api/admin/customers & POST /api/admin/customers/:id/wallet-credit & PATCH /api/admin/customers/:id/status',
  'GET /api/admin/riders & PATCH /api/admin/riders/:id/kyc & PATCH /api/admin/riders/:id/suspend & PATCH /api/admin/riders/:id/unsuspend',
  'GET /api/admin/rides & PATCH /api/admin/rides/:id/assign & PATCH /api/admin/rides/:id/status & PATCH /api/admin/rides/:id/dispute',
  'GET /api/admin/safety & PATCH /api/admin/safety/:id/assign & PATCH /api/admin/safety/:id/status',
  'GET /api/admin/passes & POST/PATCH /api/admin/pass-plans & /api/admin/pass-routes & /api/admin/pass-subscribers/:id/*',
  'GET /api/admin/fares & PATCH /api/admin/fares/:vehicle & POST/PATCH /api/admin/promos',
  'GET /api/admin/payments & PATCH /api/admin/payouts/:id & POST /api/admin/penalties & POST /api/admin/refunds',
  'GET /api/admin/super/overview & /api/admin/super/* (admins, roles, cities, commissions, settings, monitoring)',
  'GET /api/admin/notifications & PATCH /api/admin/notifications/:id/read & PATCH /api/admin/notifications/read-all',
  'Socket.IO /socket.io (admin:ops room real-time push notifications)',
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

async function apiJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('Backend API URL is not configured.');
  }
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, `Request failed (${res.status}) for ${path}`));
  }
  return (await res.json()) as T;
}

export interface PassesSnapshotDto {
  passPlans: PassPlanConfig[];
  passRoutes: PassRouteConfig[];
  routePasses: PurchasedRoutePass[];
  distancePasses: PurchasedDistancePass[];
  passUsageHistory: PassUsageRecord[];
  passRequests: PassRequestMonitorItem[];
  substituteEvents: SubstituteDriverEvent[];
}

export interface SuperGovernanceSnapshotDto {
  adminUsers: AdminUserAccount[];
  roles: RoleDefinition[];
  cities: CityConfig[];
  commissionRules: CommissionRule[];
  securityEvents: SecurityEvent[];
  serviceHealth: ServiceHealthItem[];
  globalPolicies: GlobalPolicySettings;
  featureFlags: PlatformFeatureFlags;
  auditLogs: AuditLogEntry[];
}

export const dashboardApiService = {
  isBackendConfigured: Boolean(API_BASE_URL),
  isRealtimeConfigured: Boolean(SOCKET_BASE_URL),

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
    onNotification: (item: AdminNotification) => void,
    token?: string,
    onOperationalEvent?: (eventName: string) => void
  ): () => void {
    if (!SOCKET_BASE_URL) {
      return () => {};
    }
    const socket = io(SOCKET_BASE_URL, {
      ...(token ? { auth: { token } } : {}),
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    const normalizeIncoming = (
      raw: Record<string, unknown>,
      fallbackCategory: AdminNotification['category'],
      fallbackTitle: string,
      fallbackRoute: string
    ): AdminNotification => ({
      id: typeof raw.id === 'string' ? raw.id : `rt-${Date.now()}`,
      dedupeKey:
        typeof raw.dedupeKey === 'string'
          ? raw.dedupeKey
          : `${fallbackCategory}_${String(raw.driverId ?? raw.targetEntityId ?? Date.now())}`,
      category:
        typeof raw.category === 'string'
          ? (raw.category as AdminNotification['category'])
          : fallbackCategory,
      title: typeof raw.title === 'string' ? raw.title : fallbackTitle,
      message:
        typeof raw.message === 'string'
          ? raw.message
          : typeof raw.fullName === 'string'
            ? `${raw.fullName} submitted registration for review.`
            : fallbackTitle,
      targetRoute: typeof raw.targetRoute === 'string' ? raw.targetRoute : fallbackRoute,
      targetEntityId:
        typeof raw.targetEntityId === 'string'
          ? raw.targetEntityId
          : typeof raw.driverId === 'string'
            ? raw.driverId
            : undefined,
      severity:
        raw.severity === 'critical' || raw.severity === 'warning' || raw.severity === 'success'
          ? raw.severity
          : 'info',
      read: false,
      createdAt:
        typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      timestampMs: typeof raw.timestampMs === 'number' ? raw.timestampMs : Date.now(),
      source: 'api',
    });

    socket.on('admin:notification', (payload: Record<string, unknown>) => {
      onNotification(normalizeIncoming(payload ?? {}, 'system_alert', 'Admin Alert', '/dashboard'));
      onOperationalEvent?.('admin:notification');
    });

    socket.on('admin:driver_submitted', (payload: Record<string, unknown>) => {
      onNotification(
        normalizeIncoming(payload ?? {}, 'rider_registration', 'New Captain Registration', '/captains')
      );
      onOperationalEvent?.('admin:driver_submitted');
    });

    socket.on('admin:sos_alert', (payload: Record<string, unknown>) => {
      onNotification(
        normalizeIncoming(payload ?? {}, 'system_alert', 'SOS Critical Alert', '/safety')
      );
      onOperationalEvent?.('admin:sos_alert');
    });

    socket.on('admin:support_ticket', (payload: Record<string, unknown>) => {
      onNotification(
        normalizeIncoming(payload ?? {}, 'system_alert', 'New Support Ticket', '/safety')
      );
      onOperationalEvent?.('admin:support_ticket');
    });

    socket.on('admin:ride_created', () => {
      onOperationalEvent?.('admin:ride_created');
    });

    return () => {
      socket.disconnect();
    };
  },

  async fetchCustomers(token: string): Promise<CustomerRecord[]> {
    const res = await apiJson<{ customers?: CustomerRecord[]; data?: CustomerRecord[] }>(
      '/api/admin/customers',
      {},
      token
    );
    return res.data ?? res.customers ?? [];
  },

  async creditCustomerWallet(
    customerId: string,
    amount: number,
    token: string,
    reason?: string
  ): Promise<{ customer: CustomerRecord; transaction: PaymentTransaction }> {
    const res = await apiJson<{
      data: { customer: CustomerRecord; transaction: PaymentTransaction };
    }>(
      `/api/admin/customers/${customerId}/wallet-credit`,
      {
        method: 'POST',
        body: JSON.stringify({ amount, reason }),
      },
      token
    );
    return res.data;
  },

  async updateCustomerStatus(
    customerId: string,
    status: CustomerRecord['status'],
    token: string
  ): Promise<CustomerRecord> {
    const res = await apiJson<{ data: CustomerRecord }>(
      `/api/admin/customers/${customerId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token
    );
    return res.data;
  },

  async fetchRides(token: string): Promise<RideRecord[]> {
    const res = await apiJson<{ rides?: RideRecord[]; data?: RideRecord[] }>(
      '/api/admin/rides',
      {},
      token
    );
    return res.data ?? res.rides ?? [];
  },

  async assignCaptainToRide(
    rideId: string,
    payload: { captainId?: string; captainName?: string; isReassignment?: boolean },
    token: string
  ): Promise<RideRecord> {
    const res = await apiJson<{ data: RideRecord }>(
      `/api/admin/rides/${rideId}/assign`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
    return res.data;
  },

  async updateRideStatus(
    rideId: string,
    status: RideRecord['status'],
    token: string,
    reason?: string
  ): Promise<RideRecord> {
    const res = await apiJson<{ data: RideRecord }>(
      `/api/admin/rides/${rideId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      },
      token
    );
    return res.data;
  },

  async resolveRideDispute(
    rideId: string,
    disputeStatus: 'Open' | 'Resolved',
    token: string,
    reason?: string
  ): Promise<RideRecord> {
    const res = await apiJson<{ data: RideRecord }>(
      `/api/admin/rides/${rideId}/dispute`,
      {
        method: 'PATCH',
        body: JSON.stringify({ disputeStatus, reason }),
      },
      token
    );
    return res.data;
  },

  async fetchSafetyTickets(token: string): Promise<SafetyTicket[]> {
    const res = await apiJson<{ tickets?: SafetyTicket[]; data?: SafetyTicket[] }>(
      '/api/admin/safety',
      {},
      token
    );
    return res.data ?? res.tickets ?? [];
  },

  async assignSafetyTicket(
    ticketId: string,
    assignedTo: string,
    token: string
  ): Promise<SafetyTicket> {
    const res = await apiJson<{ data: SafetyTicket }>(
      `/api/admin/safety/${ticketId}/assign`,
      {
        method: 'PATCH',
        body: JSON.stringify({ assignedTo }),
      },
      token
    );
    return res.data;
  },

  async updateSafetyTicketStatus(
    ticketId: string,
    status: SafetyTicket['status'],
    token: string,
    resolutionNote?: string
  ): Promise<SafetyTicket> {
    const res = await apiJson<{ data: SafetyTicket }>(
      `/api/admin/safety/${ticketId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, resolutionNote }),
      },
      token
    );
    return res.data;
  },

  async fetchPassesSnapshot(token: string): Promise<PassesSnapshotDto> {
    const res = await apiJson<{ data: PassesSnapshotDto }>('/api/admin/passes', {}, token);
    return res.data;
  },

  async createPassPlan(plan: Omit<PassPlanConfig, 'id'>, token: string): Promise<PassPlanConfig> {
    const res = await apiJson<{ data: PassPlanConfig }>(
      '/api/admin/pass-plans',
      { method: 'POST', body: JSON.stringify(plan) },
      token
    );
    return res.data;
  },

  async updatePassPlan(
    planId: string,
    patch: Partial<PassPlanConfig>,
    token: string
  ): Promise<PassPlanConfig> {
    const res = await apiJson<{ data: PassPlanConfig }>(
      `/api/admin/pass-plans/${planId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
    return res.data;
  },

  async createPassRoute(
    route: Omit<PassRouteConfig, 'id'>,
    token: string
  ): Promise<PassRouteConfig> {
    const res = await apiJson<{ data: PassRouteConfig }>(
      '/api/admin/pass-routes',
      { method: 'POST', body: JSON.stringify(route) },
      token
    );
    return res.data;
  },

  async togglePassRoute(routeId: string, token: string): Promise<PassRouteConfig> {
    const res = await apiJson<{ data: PassRouteConfig }>(
      `/api/admin/pass-routes/${routeId}`,
      { method: 'PATCH', body: JSON.stringify({}) },
      token
    );
    return res.data;
  },

  async extendPassValidity(passId: string, extraDays: number, token: string): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/extend`,
      { method: 'POST', body: JSON.stringify({ extraDays }) },
      token
    );
  },

  async addBonusPassAllowance(passId: string, bonusAmount: number, token: string): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/bonus`,
      { method: 'POST', body: JSON.stringify({ bonusAmount }) },
      token
    );
  },

  async refundPass(passId: string, mode: 'full' | 'pro-rata', token: string): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/refund`,
      { method: 'POST', body: JSON.stringify({ mode }) },
      token
    );
  },

  async assignFixedDriverToPass(
    passId: string,
    payload: { captainId?: string; captainName?: string },
    token: string
  ): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/assign-driver`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  async updateRoutePassSchedule(
    passId: string,
    patch: Pick<PurchasedRoutePass, 'scheduleWindow' | 'pickupLocation' | 'dropLocation'>,
    token: string
  ): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/schedule`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
  },

  async toggleDistanceOverrunPolicy(passId: string, token: string): Promise<void> {
    await apiJson(
      `/api/admin/pass-subscribers/${passId}/overrun-policy`,
      { method: 'PATCH', body: JSON.stringify({}) },
      token
    );
  },

  async fetchPaymentsAndPayouts(
    token: string
  ): Promise<{ payouts: PayoutRequest[]; transactions: PaymentTransaction[] }> {
    const res = await apiJson<{
      data: { payouts: PayoutRequest[]; transactions: PaymentTransaction[] };
    }>('/api/admin/payments', {}, token);
    return res.data;
  },

  async updatePayoutStatus(
    payoutId: string,
    status: PayoutRequest['status'],
    token: string
  ): Promise<PayoutRequest> {
    const res = await apiJson<{ data: PayoutRequest }>(
      `/api/admin/payouts/${payoutId}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      token
    );
    return res.data;
  },

  async recordDriverPenalty(
    payload: { driverId?: string; captainName?: string; amount: number; reason: string },
    token: string
  ): Promise<{ transaction: PaymentTransaction }> {
    const res = await apiJson<{ data: { transaction: PaymentTransaction } }>(
      '/api/admin/penalties',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
    return res.data;
  },

  async resolvePaymentDispute(
    payload: { transactionId?: string; customerId?: string; amount?: number; note: string },
    token: string
  ): Promise<void> {
    await apiJson(
      '/api/admin/refunds',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  async fetchFaresAndPromos(
    token: string
  ): Promise<{ rateCards: RateCardConfig[]; promos: PromoCode[] }> {
    const res = await apiJson<{
      data: { rateCards: RateCardConfig[]; promos: PromoCode[] };
    }>('/api/admin/fares', {}, token);
    return res.data;
  },

  async updateRateCard(
    vehicleType: VehicleCategory,
    patch: Partial<Omit<RateCardConfig, 'vehicleType'>>,
    token: string
  ): Promise<RateCardConfig> {
    const res = await apiJson<{ data: RateCardConfig }>(
      `/api/admin/fares/${encodeURIComponent(vehicleType)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
    return res.data;
  },

  async addPromo(
    payload: { code: string; discountAmount: number; minFare: number },
    token: string
  ): Promise<PromoCode> {
    const res = await apiJson<{ data: PromoCode }>(
      '/api/admin/promos',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
    return res.data;
  },

  async togglePromo(code: string, token: string): Promise<PromoCode> {
    const res = await apiJson<{ data: PromoCode }>(
      `/api/admin/promos/${encodeURIComponent(code)}`,
      { method: 'PATCH', body: JSON.stringify({}) },
      token
    );
    return res.data;
  },

  async fetchSuperOverview(token: string): Promise<SuperGovernanceSnapshotDto> {
    const res = await apiJson<{ data: SuperGovernanceSnapshotDto }>(
      '/api/admin/super/overview',
      {},
      token
    );
    return res.data;
  },

  async fetchSystemMonitoring(token: string): Promise<ServiceHealthItem[]> {
    const res = await apiJson<{ data: ServiceHealthItem[] }>(
      '/api/admin/super/monitoring',
      {},
      token
    );
    return res.data;
  },

  async createAdminUser(
    payload: {
      name: string;
      email: string;
      role: PortalRole;
      subRole?: AdminSubRole;
      zone: string;
      permissions: string[];
      restrictedModules?: string[];
    },
    token: string
  ): Promise<AdminUserAccount> {
    const res = await apiJson<{ data: AdminUserAccount }>(
      '/api/admin/super/admins',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
    return res.data;
  },

  async updateAdminUser(
    adminId: string,
    patch: Partial<
      Pick<AdminUserAccount, 'name' | 'zone' | 'role' | 'subRole' | 'permissions' | 'restrictedModules'>
    >,
    token: string
  ): Promise<AdminUserAccount> {
    const res = await apiJson<{ data: AdminUserAccount }>(
      `/api/admin/super/admins/${adminId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
    return res.data;
  },

  async toggleAdminUserStatus(adminId: string, token: string): Promise<AdminUserAccount> {
    const res = await apiJson<{ data: AdminUserAccount }>(
      `/api/admin/super/admins/${adminId}/status`,
      { method: 'PATCH', body: JSON.stringify({}) },
      token
    );
    return res.data;
  },

  async createRoleDefinition(
    role: Omit<RoleDefinition, 'id'>,
    token: string
  ): Promise<RoleDefinition> {
    const res = await apiJson<{ data: RoleDefinition }>(
      '/api/admin/super/roles',
      { method: 'POST', body: JSON.stringify(role) },
      token
    );
    return res.data;
  },

  async updateRoleModules(
    roleId: string,
    modules: string[],
    token: string
  ): Promise<RoleDefinition> {
    const res = await apiJson<{ data: RoleDefinition }>(
      `/api/admin/super/roles/${roleId}`,
      { method: 'PATCH', body: JSON.stringify({ modules }) },
      token
    );
    return res.data;
  },

  async deleteRoleDefinition(roleId: string, token: string): Promise<void> {
    await apiJson(`/api/admin/super/roles/${roleId}`, { method: 'DELETE' }, token);
  },

  async createCity(
    city: Omit<CityConfig, 'id' | 'activeRidesCount'>,
    token: string
  ): Promise<CityConfig> {
    const res = await apiJson<{ data: CityConfig }>(
      '/api/admin/super/cities',
      { method: 'POST', body: JSON.stringify(city) },
      token
    );
    return res.data;
  },

  async updateCity(
    cityId: string,
    patch: Partial<Omit<CityConfig, 'id'>>,
    token: string
  ): Promise<CityConfig> {
    const res = await apiJson<{ data: CityConfig }>(
      `/api/admin/super/cities/${cityId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
    return res.data;
  },

  async addCommissionRule(
    rule: Omit<CommissionRule, 'id' | 'updatedAt' | 'updatedBy'>,
    token: string
  ): Promise<CommissionRule> {
    const res = await apiJson<{ data: CommissionRule }>(
      '/api/admin/super/commissions',
      { method: 'POST', body: JSON.stringify(rule) },
      token
    );
    return res.data;
  },

  async updateCommissionRule(
    ruleId: string,
    patch: Partial<Pick<CommissionRule, 'commissionPct' | 'passFixedPayoutPerRide' | 'passFixedPayoutPerKm'>>,
    token: string
  ): Promise<CommissionRule> {
    const res = await apiJson<{ data: CommissionRule }>(
      `/api/admin/super/commissions/${ruleId}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    );
    return res.data;
  },

  async updateGovernanceSettings(
    payload: {
      featureFlags?: Partial<PlatformFeatureFlags>;
      globalPolicies?: Partial<GlobalPolicySettings>;
    },
    token: string
  ): Promise<{ featureFlags: PlatformFeatureFlags; globalPolicies: GlobalPolicySettings }> {
    const res = await apiJson<{
      data: { featureFlags: PlatformFeatureFlags; globalPolicies: GlobalPolicySettings };
    }>(
      '/api/admin/super/settings',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
    return res.data;
  },
};
