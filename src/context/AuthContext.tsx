import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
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

interface AuthContextValue {
  session: PortalSession | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  loginWithCredentials: (payload: LoginPayload) => Promise<AuthActionResult<PortalSession>>;
  signupCityAdmin: (payload: CityAdminSignupPayload) => Promise<AuthActionResult<AuthUserRecord>>;
  signupSuperAdmin: (payload: SuperAdminSignupPayload) => Promise<AuthActionResult<AuthUserRecord>>;
  requestPasswordResetOtp: (
    identifier: string
  ) => Promise<AuthActionResult<{ devOtpPreview: string; maskedTarget: string }>>;
  verifyResetOtp: (identifier: string, otp: string) => Promise<AuthActionResult>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<AuthActionResult>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthActionResult<PortalSession>>;
  changePassword: (payload: ChangePasswordPayload) => Promise<AuthActionResult>;
  switchRole: (role: PortalRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<PortalSession | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    void authService.getStoredSession().then((stored) => {
      if (!mounted) return;
      setSession(stored);
      setIsHydrated(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const loginWithCredentials = async (payload: LoginPayload) => {
    const result = await authService.login(payload);
    if (result.ok && result.data) {
      setSession(result.data);
    }
    return result;
  };

  const signupCityAdmin = async (payload: CityAdminSignupPayload) => {
    return authService.signupCityAdmin(payload);
  };

  const signupSuperAdmin = async (payload: SuperAdminSignupPayload) => {
    return authService.signupSuperAdmin(payload);
  };

  const requestPasswordResetOtp = async (identifier: string) => {
    return authService.requestPasswordResetOtp(identifier);
  };

  const verifyResetOtp = async (identifier: string, otp: string) => {
    return authService.verifyResetOtp(identifier, otp);
  };

  const resetPassword = async (payload: ResetPasswordPayload) => {
    return authService.resetPassword(payload);
  };

  const updateProfile = async (payload: UpdateProfilePayload) => {
    if (!session) {
      return { ok: false, message: 'No active session found.' };
    }
    const result = await authService.updateProfile(session, payload);
    if (result.ok && result.data) {
      setSession(result.data);
    }
    return result;
  };

  const changePassword = async (payload: ChangePasswordPayload) => {
    if (!session) {
      return { ok: false, message: 'No active session found.' };
    }
    return authService.changePassword(session, payload);
  };

  const switchRole = async (role: PortalRole) => {
    if (!session) return;
    if (role === 'SUPER_ADMIN' && session.accountRole !== 'SUPER_ADMIN') {
      return;
    }
    const updated: PortalSession = {
      ...session,
      role,
    };
    await authService.persistSession(updated);
    setSession(updated);
  };

  const logout = async () => {
    await authService.logout();
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        isHydrated,
        isAuthenticated: Boolean(session),
        loginWithCredentials,
        signupCityAdmin,
        signupSuperAdmin,
        requestPasswordResetOtp,
        verifyResetOtp,
        resetPassword,
        updateProfile,
        changePassword,
        switchRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
