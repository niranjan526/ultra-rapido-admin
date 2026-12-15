import { normalizePhone } from '../services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

export interface PasswordRuleResult {
  minLength: boolean;
  hasUpper: boolean;
  hasLower: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isValid: boolean;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Enter a valid email address.';
  return null;
}

export function validateMobile(phone: string): string | null {
  const normalized = normalizePhone(phone);
  if (!normalized) return 'Mobile number is required.';
  if (!PHONE_REGEX.test(normalized)) {
    return 'Enter a valid 10-digit mobile number (starting with 6–9).';
  }
  return null;
}

export function validateIdentifier(identifier: string): string | null {
  const trimmed = identifier.trim();
  if (!trimmed) return 'Enter your email address or mobile number.';
  if (trimmed.includes('@')) {
    return EMAIL_REGEX.test(trimmed) ? null : 'Enter a valid email address.';
  }
  const normalized = normalizePhone(trimmed);
  if (!PHONE_REGEX.test(normalized)) {
    return 'Enter a valid email address or 10-digit mobile number.';
  }
  return null;
}

export function evaluatePasswordStrength(password: string): PasswordRuleResult {
  const minLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  return {
    minLength,
    hasUpper,
    hasLower,
    hasNumber,
    hasSpecial,
    isValid: minLength && hasUpper && hasLower && hasNumber && hasSpecial,
  };
}

export function validateName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
  return null;
}

export function validateOtp(otp: string): string | null {
  const clean = otp.trim();
  if (!clean) return 'Verification OTP is required.';
  if (!/^\d{6}$/.test(clean)) return 'Enter the 6-digit numeric OTP.';
  return null;
}
