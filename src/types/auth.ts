export type PortalRole = 'ADMIN' | 'SUPER_ADMIN';

export type AccountRole = PortalRole;

export interface PortalSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: PortalRole;
  accountRole: AccountRole;
  zone: string;
  token: string;
  issuedAt: string;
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
