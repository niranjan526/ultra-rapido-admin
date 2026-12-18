import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  AuthActionResult,
  AuthUserRecord,
  ChangePasswordPayload,
  CityAdminSignupPayload,
  LoginPayload,
  PortalRole,
  PortalSession,
  ResetPasswordPayload,
  SuperAdminSignupPayload,
  UpdateProfilePayload,
} from '../types/auth';

const SESSION_KEY = 'ultra_rapido_auth_session_v1';
const USERS_KEY = 'ultra_rapido_auth_users_v1';
const OTP_KEY = 'ultra_rapido_reset_otp_v1';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const SEEDED_USERS: AuthUserRecord[] = [
  {
    id: 'usr-super-1',
    name: 'Arjun Malhotra',
    email: 'superadmin@ultrarapido.in',
    phone: '9848000001',
    password: 'Password@123',
    accountRole: 'SUPER_ADMIN',
    zone: 'All Cities',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-admin-1',
    name: 'Kiran Varma',
    email: 'kiran.admin@ultrarapido.in',
    phone: '9848000002',
    password: 'Password@123',
    accountRole: 'ADMIN',
    zone: 'Hyderabad',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'usr-admin-2',
    name: 'Ops Bengaluru',
    email: 'ops.bangalore@ultrarapido.in',
    phone: '9848000003',
    password: 'Password@123',
    accountRole: 'ADMIN',
    zone: 'Bengaluru',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

interface StoredOtpRecord {
  identifier: string;
  userId: string;
  otp: string;
  expiresAt: number;
  verified: boolean;
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

async function loadUsers(): Promise<AuthUserRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    if (!raw) {
      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(SEEDED_USERS));
      return [...SEEDED_USERS];
    }
    const parsed = JSON.parse(raw) as AuthUserRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEEDED_USERS];
  } catch {
    return [...SEEDED_USERS];
  }
}

async function saveUsers(users: AuthUserRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function findUserByIdentifier(
  users: AuthUserRecord[],
  identifier: string
): AuthUserRecord | undefined {
  const trimmed = identifier.trim().toLowerCase();
  const normalized = normalizePhone(identifier);
  return users.find(
    (u) =>
      u.email.toLowerCase() === trimmed ||
      (normalized.length >= 10 && normalizePhone(u.phone) === normalized)
  );
}

function createSessionFromUser(user: AuthUserRecord, roleOverride?: PortalRole): PortalSession {
  const portalRole: PortalRole =
    roleOverride && user.accountRole === 'SUPER_ADMIN'
      ? roleOverride
      : user.accountRole === 'SUPER_ADMIN'
      ? 'SUPER_ADMIN'
      : 'ADMIN';
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: portalRole,
    accountRole: user.accountRole,
    zone: user.zone,
    token: `ur-session-${user.id}-${Date.now()}`,
    twoFactorEnabled: true,
    notificationPrefs: {
      rideAlerts: true,
      passAlerts: true,
      sosEscalations: true,
      substituteEvents: true,
    },
    superSecurityPrefs: {
      failedLoginAlerts: true,
      roleMutationAlerts: true,
      sensitiveActionConfirm: true,
    },
    loginHistory: [
      {
        id: `lh-${Date.now()}`,
        device:
          portalRole === 'SUPER_ADMIN'
            ? 'Super Admin Portal · Web/OTP Verified'
            : 'Admin Mobile Portal · Web/Expo',
        location: user.zone || (portalRole === 'SUPER_ADMIN' ? 'All Cities' : 'Hyderabad'),
        timestamp: 'Current session · Just now',
        method: 'Password + OTP',
        status: 'Success',
      },
      {
        id: 'lh-prev-1',
        device:
          portalRole === 'SUPER_ADMIN'
            ? 'Hardware-Verified Chrome Desktop Frame'
            : 'Android Pixel 7 · Expo Go',
        location: user.zone || 'Hyderabad',
        timestamp: 'Yesterday · 18:14',
        method: 'Password + OTP',
        status: 'Success',
      },
    ],
    issuedAt: new Date().toISOString(),
  };
}

export const authService = {
  apiConfigured: Boolean(API_BASE_URL),

  async getStoredSession(): Promise<PortalSession | null> {
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PortalSession;
      if (!parsed?.email || !parsed?.role || !parsed?.token) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  async persistSession(session: PortalSession | null): Promise<void> {
    try {
      if (!session) {
        await AsyncStorage.removeItem(SESSION_KEY);
      } else {
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch {
      // Ignore storage errors
    }
  },

  async login(payload: LoginPayload): Promise<AuthActionResult<PortalSession>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as AuthActionResult<PortalSession>;
      if (json.ok && json.data) await this.persistSession(json.data);
      return json;
    }

    const users = await loadUsers();
    const user = findUserByIdentifier(users, payload.identifier);
    if (!user || user.password !== payload.password) {
      return {
        ok: false,
        message: 'Invalid email/mobile number or password. Please verify your credentials.',
      };
    }

    if (payload.preferredRole === 'SUPER_ADMIN' && user.accountRole !== 'SUPER_ADMIN') {
      return {
        ok: false,
        message:
          'This account does not have Super Admin clearance. Switch to Admin (City Ops) or use a Super Admin account.',
      };
    }

    const effectiveRole: PortalRole =
      user.accountRole === 'SUPER_ADMIN' ? payload.preferredRole ?? 'SUPER_ADMIN' : 'ADMIN';

    const session = createSessionFromUser(user, effectiveRole);
    await this.persistSession(session);
    return {
      ok: true,
      message: `Welcome back, ${user.name}!`,
      data: session,
    };
  },

  async signupCityAdmin(
    payload: CityAdminSignupPayload
  ): Promise<AuthActionResult<AuthUserRecord>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, role: 'ADMIN' }),
      });
      return (await res.json()) as AuthActionResult<AuthUserRecord>;
    }

    const users = await loadUsers();
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(payload.phone);

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        message: 'An admin account with this work email is already registered.',
      };
    }

    if (users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      return {
        ok: false,
        message: 'An admin account with this mobile number is already registered.',
      };
    }

    const newUser: AuthUserRecord = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: payload.password,
      accountRole: 'ADMIN',
      zone: payload.zone.trim() || 'Hyderabad',
      createdAt: new Date().toISOString(),
    };

    await saveUsers([newUser, ...users]);
    return {
      ok: true,
      message: 'City Admin account created successfully! You can now sign in.',
      data: newUser,
    };
  },

  async signupSuperAdmin(
    payload: SuperAdminSignupPayload
  ): Promise<AuthActionResult<AuthUserRecord>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/super-admin/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, role: 'SUPER_ADMIN' }),
      });
      return (await res.json()) as AuthActionResult<AuthUserRecord>;
    }

    // Without a connected authorization backend, never allow unverified Super Admin self-registration.
    return {
      ok: false,
      message:
        'Super Admin registration requires backend invitation verification (POST /api/auth/super-admin/signup) or provisioning by an authorized Super Admin.',
    };
  },

  async requestPasswordResetOtp(
    identifier: string
  ): Promise<AuthActionResult<{ devOtpPreview: string; maskedTarget: string }>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      return (await res.json()) as AuthActionResult<{
        devOtpPreview: string;
        maskedTarget: string;
      }>;
    }

    const users = await loadUsers();
    const user = findUserByIdentifier(users, identifier);
    if (!user) {
      return {
        ok: false,
        message: 'No registered account found for that email or mobile number.',
      };
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const record: StoredOtpRecord = {
      identifier: identifier.trim(),
      userId: user.id,
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
      verified: false,
    };

    await AsyncStorage.setItem(OTP_KEY, JSON.stringify(record));

    const maskedTarget = user.email.replace(/(^.).*(@.*$)/, '$1***$2');
    return {
      ok: true,
      message: `A 6-digit verification OTP has been generated for ${maskedTarget}.`,
      data: {
        devOtpPreview: otp,
        maskedTarget,
      },
    };
  },

  async verifyResetOtp(identifier: string, otp: string): Promise<AuthActionResult> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, otp }),
      });
      return (await res.json()) as AuthActionResult;
    }

    const raw = await AsyncStorage.getItem(OTP_KEY);
    if (!raw) {
      return { ok: false, message: 'No active OTP request found. Please request a new OTP.' };
    }

    const record = JSON.parse(raw) as StoredOtpRecord;
    if (Date.now() > record.expiresAt) {
      return { ok: false, message: 'OTP has expired. Please request a new verification code.' };
    }

    const users = await loadUsers();
    const user = findUserByIdentifier(users, identifier);
    if (!user || user.id !== record.userId) {
      return { ok: false, message: 'OTP session does not match this account.' };
    }

    if (record.otp !== otp.trim()) {
      return { ok: false, message: 'Incorrect 6-digit OTP. Please check and try again.' };
    }

    await AsyncStorage.setItem(OTP_KEY, JSON.stringify({ ...record, verified: true }));
    return { ok: true, message: 'OTP verified. You may now set a new password.' };
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<AuthActionResult> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return (await res.json()) as AuthActionResult;
    }

    const raw = await AsyncStorage.getItem(OTP_KEY);
    if (!raw) {
      return { ok: false, message: 'OTP verification required before resetting password.' };
    }

    const record = JSON.parse(raw) as StoredOtpRecord;
    if (!record.verified || record.otp !== payload.otp.trim() || Date.now() > record.expiresAt) {
      return { ok: false, message: 'Invalid or expired OTP verification state.' };
    }

    const users = await loadUsers();
    const idx = users.findIndex((u) => u.id === record.userId);
    if (idx === -1) {
      return { ok: false, message: 'User account could not be found.' };
    }

    users[idx] = { ...users[idx], password: payload.newPassword };
    await saveUsers(users);
    await AsyncStorage.removeItem(OTP_KEY);

    return {
      ok: true,
      message: 'Password has been reset successfully. Sign in with your new password.',
    };
  },

  async updateProfile(
    currentSession: PortalSession,
    payload: UpdateProfilePayload
  ): Promise<AuthActionResult<PortalSession>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentSession.token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as AuthActionResult<PortalSession>;
      if (json.ok && json.data) await this.persistSession(json.data);
      return json;
    }

    const users = await loadUsers();
    const cleanPhone = normalizePhone(payload.phone);
    const updatedUsers = users.map((u) =>
      u.id === currentSession.id
        ? {
            ...u,
            name: payload.name.trim(),
            phone: cleanPhone || u.phone,
            zone: payload.zone.trim() || u.zone,
          }
        : u
    );
    await saveUsers(updatedUsers);

    const updatedSession: PortalSession = {
      ...currentSession,
      name: payload.name.trim(),
      phone: cleanPhone || currentSession.phone,
      zone: payload.zone.trim() || currentSession.zone,
      photoUrl: payload.photoUrl,
      twoFactorEnabled: payload.twoFactorEnabled ?? currentSession.twoFactorEnabled,
      notificationPrefs: payload.notificationPrefs ?? currentSession.notificationPrefs,
      superSecurityPrefs: payload.superSecurityPrefs ?? currentSession.superSecurityPrefs,
    };
    await this.persistSession(updatedSession);
    return {
      ok: true,
      message: 'Super Admin profile and security preferences saved.',
      data: updatedSession,
    };
  },

  async changePassword(
    currentSession: PortalSession,
    payload: ChangePasswordPayload
  ): Promise<AuthActionResult> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentSession.token}`,
        },
        body: JSON.stringify(payload),
      });
      return (await res.json()) as AuthActionResult;
    }

    const users = await loadUsers();
    const idx = users.findIndex((u) => u.id === currentSession.id);
    if (idx === -1) {
      return { ok: false, message: 'Signed-in Super Admin account record could not be located.' };
    }
    if (users[idx].password !== payload.currentPassword) {
      return { ok: false, message: 'Current password is incorrect.' };
    }
    if (payload.newPassword === payload.currentPassword) {
      return { ok: false, message: 'New password must be different from your current password.' };
    }

    users[idx] = { ...users[idx], password: payload.newPassword };
    await saveUsers(users);
    return {
      ok: true,
      message: 'Super Admin password updated securely.',
    };
  },

  async logout(): Promise<void> {
    await this.persistSession(null);
  },
};
