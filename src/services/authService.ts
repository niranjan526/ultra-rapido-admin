import type {
  AuthActionResult,
  AuthUserRecord,
  LoginPayload,
  PortalRole,
  PortalSession,
  ResetPasswordPayload,
  SignupPayload,
} from '../types/auth';

const SESSION_KEY = 'ultra_rapido_auth_session_v1';
const USERS_KEY = 'ultra_rapido_auth_users_v1';
const OTP_KEY = 'ultra_rapido_reset_otp_v1';

const API_BASE_URL =
  typeof import.meta !== 'undefined'
    ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL
    : undefined;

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

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

function loadUsers(): AuthUserRecord[] {
  const storage = getStorage();
  if (!storage) return [...SEEDED_USERS];
  try {
    const raw = storage.getItem(USERS_KEY);
    if (!raw) {
      storage.setItem(USERS_KEY, JSON.stringify(SEEDED_USERS));
      return [...SEEDED_USERS];
    }
    const parsed = JSON.parse(raw) as AuthUserRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEEDED_USERS];
  } catch {
    return [...SEEDED_USERS];
  }
}

function saveUsers(users: AuthUserRecord[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function findUserByIdentifier(users: AuthUserRecord[], identifier: string): AuthUserRecord | undefined {
  const trimmed = identifier.trim().toLowerCase();
  const normalizedPhone = normalizePhone(identifier);
  return users.find(
    (u) =>
      u.email.toLowerCase() === trimmed ||
      (normalizedPhone.length >= 10 && normalizePhone(u.phone) === normalizedPhone)
  );
}

function createSessionFromUser(user: AuthUserRecord, roleOverride?: PortalRole): PortalSession {
  const portalRole: PortalRole =
    roleOverride ?? (user.accountRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN');
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: portalRole,
    accountRole: user.accountRole,
    zone: user.zone,
    token: `ur-session-${user.id}-${Date.now()}`,
    issuedAt: new Date().toISOString(),
  };
}

export const authService = {
  apiConfigured: Boolean(API_BASE_URL),

  getStoredSession(): PortalSession | null {
    const storage = getStorage();
    if (!storage) return null;
    try {
      const raw = storage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PortalSession;
      if (!parsed?.email || !parsed?.role || !parsed?.token) return null;
      return parsed;
    } catch {
      return null;
    }
  },

  persistSession(session: PortalSession | null): void {
    const storage = getStorage();
    if (!storage) return;
    try {
      if (!session) {
        storage.removeItem(SESSION_KEY);
      } else {
        storage.setItem(SESSION_KEY, JSON.stringify(session));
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
      if (json.ok && json.data) this.persistSession(json.data);
      return json;
    }

    const users = loadUsers();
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
        message: 'This account does not have Super Admin clearance. Switch to Admin (City Ops) or use a Super Admin account.',
      };
    }

    const effectiveRole: PortalRole =
      user.accountRole === 'SUPER_ADMIN'
        ? payload.preferredRole ?? 'SUPER_ADMIN'
        : 'ADMIN';

    const session = createSessionFromUser(user, effectiveRole);
    this.persistSession(session);
    return {
      ok: true,
      message: `Welcome back, ${user.name}!`,
      data: session,
    };
  },

  loginDemo(role: PortalRole, email?: string): PortalSession {
    const users = loadUsers();
    const matched = email ? findUserByIdentifier(users, email) : undefined;
    const session: PortalSession =
      role === 'SUPER_ADMIN'
        ? {
            id: matched?.id ?? 'usr-super-1',
            name: matched?.name ?? 'Arjun Malhotra',
            email: email?.trim() || 'superadmin@ultrarapido.in',
            phone: matched?.phone ?? '9848000001',
            role: 'SUPER_ADMIN',
            accountRole: 'SUPER_ADMIN',
            zone: matched?.zone ?? 'All Cities',
            token: `ur-demo-${Date.now()}`,
            issuedAt: new Date().toISOString(),
          }
        : {
            id: matched?.id ?? 'usr-admin-1',
            name: matched?.name ?? 'Kiran Varma',
            email: email?.trim() || 'kiran.admin@ultrarapido.in',
            phone: matched?.phone ?? '9848000002',
            role: 'ADMIN',
            accountRole: 'ADMIN',
            zone: matched?.zone ?? 'Hyderabad',
            token: `ur-demo-${Date.now()}`,
            issuedAt: new Date().toISOString(),
          };
    this.persistSession(session);
    return session;
  },

  async signup(payload: SignupPayload): Promise<AuthActionResult<AuthUserRecord>> {
    if (API_BASE_URL) {
      const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return (await res.json()) as AuthActionResult<AuthUserRecord>;
    }

    const users = loadUsers();
    const cleanEmail = payload.email.trim().toLowerCase();
    const cleanPhone = normalizePhone(payload.phone);

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        message: 'An account with this email address is already registered.',
      };
    }

    if (users.some((u) => normalizePhone(u.phone) === cleanPhone)) {
      return {
        ok: false,
        message: 'An account with this mobile number is already registered.',
      };
    }

    const newUser: AuthUserRecord = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: payload.password,
      accountRole: payload.accountRole,
      zone: payload.zone.trim() || 'Hyderabad',
      createdAt: new Date().toISOString(),
    };

    saveUsers([newUser, ...users]);
    return {
      ok: true,
      message: 'Account created successfully! You can now sign in with your credentials.',
      data: newUser,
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
      return (await res.json()) as AuthActionResult<{ devOtpPreview: string; maskedTarget: string }>;
    }

    const users = loadUsers();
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

    const storage = getStorage();
    storage?.setItem(OTP_KEY, JSON.stringify(record));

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

    const storage = getStorage();
    const raw = storage?.getItem(OTP_KEY);
    if (!raw) {
      return { ok: false, message: 'No active OTP request found. Please request a new OTP.' };
    }

    const record = JSON.parse(raw) as StoredOtpRecord;
    if (Date.now() > record.expiresAt) {
      return { ok: false, message: 'OTP has expired. Please request a new verification code.' };
    }

    const users = loadUsers();
    const user = findUserByIdentifier(users, identifier);
    if (!user || user.id !== record.userId) {
      return { ok: false, message: 'OTP session does not match this account.' };
    }

    if (record.otp !== otp.trim()) {
      return { ok: false, message: 'Incorrect 6-digit OTP. Please check and try again.' };
    }

    storage?.setItem(OTP_KEY, JSON.stringify({ ...record, verified: true }));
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

    const storage = getStorage();
    const raw = storage?.getItem(OTP_KEY);
    if (!raw) {
      return { ok: false, message: 'OTP verification required before resetting password.' };
    }

    const record = JSON.parse(raw) as StoredOtpRecord;
    if (!record.verified || record.otp !== payload.otp.trim() || Date.now() > record.expiresAt) {
      return { ok: false, message: 'Invalid or expired OTP verification state.' };
    }

    const users = loadUsers();
    const idx = users.findIndex((u) => u.id === record.userId);
    if (idx === -1) {
      return { ok: false, message: 'User account could not be found.' };
    }

    users[idx] = { ...users[idx], password: payload.newPassword };
    saveUsers(users);
    storage?.removeItem(OTP_KEY);

    return {
      ok: true,
      message: 'Password has been reset successfully. Sign in with your new password.',
    };
  },

  logout(): void {
    this.persistSession(null);
  },
};
