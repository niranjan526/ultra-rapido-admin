export type PortalRole = 'ADMIN' | 'SUPER_ADMIN';

export type AccountRole = PortalRole;

export interface ProfileNotificationPrefs {
  rideAlerts: boolean;
  passAlerts: boolean;
  sosEscalations: boolean;
  substituteEvents: boolean;
}

export interface SuperSecurityPrefs {
  failedLoginAlerts: boolean;
  roleMutationAlerts: boolean;
  sensitiveActionConfirm: boolean;
}

export interface LoginHistoryEntry {
  id: string;
  device: string;
  location: string;
  timestamp: string;
  method: 'Password + OTP' | 'Session Restore';
  status: 'Success' | 'Failed Attempt';
}

export interface PortalSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  photoUrl?: string;
  role: PortalRole;
  accountRole: AccountRole;
  zone: string;
  twoFactorEnabled?: boolean;
  notificationPrefs?: ProfileNotificationPrefs;
  superSecurityPrefs?: SuperSecurityPrefs;
  loginHistory?: LoginHistoryEntry[];
  token: string;
  issuedAt: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string;
  zone: string;
  photoUrl?: string;
  twoFactorEnabled?: boolean;
  notificationPrefs?: ProfileNotificationPrefs;
  superSecurityPrefs?: SuperSecurityPrefs;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AuthUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  accountRole: AccountRole;
  zone: string;
  createdAt: string;
}

export interface CityAdminSignupPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  zone: string;
  acceptedTerms: boolean;
}

export interface SuperAdminSignupPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  inviteCode: string;
  acceptedTerms: boolean;
}

export interface LoginPayload {
  identifier: string; // email or mobile number
  password: string;
  preferredRole?: PortalRole;
}

export interface ResetPasswordPayload {
  identifier: string;
  otp: string;
  newPassword: string;
}

export interface AuthActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
}
