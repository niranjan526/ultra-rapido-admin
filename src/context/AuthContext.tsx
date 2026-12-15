import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import type {
  AuthActionResult,
  AuthUserRecord,
  LoginPayload,
  PortalRole,
  PortalSession,
  ResetPasswordPayload,
  SignupPayload,
} from '../types/auth';

interface AuthContextValue {
  session: PortalSession | null;
  isHydrated: boolean;
  isAuthenticated: boolean;
  login: (role: PortalRole, email?: string) => Promise<void>;
  loginWithCredentials: (payload: LoginPayload) => Promise<AuthActionResult<PortalSession>>;
  signup: (payload: SignupPayload) => Promise<AuthActionResult<AuthUserRecord>>;
  requestPasswordResetOtp: (
    identifier: string
  ) => Promise<AuthActionResult<{ devOtpPreview: string; maskedTarget: string }>>;
  verifyResetOtp: (identifier: string, otp: string) => Promise<AuthActionResult>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<AuthActionResult>;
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

  const login = async (role: PortalRole, email?: string) => {
    const next = await authService.loginDemo(role, email);
    setSession(next);
  };

  const loginWithCredentials = async (payload: LoginPayload) => {
    const result = await authService.login(payload);
    if (result.ok && result.data) {
      setSession(result.data);
    }
    return result;
  };

  const signup = async (payload: SignupPayload) => {
    return authService.signup(payload);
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

  const switchRole = async (role: PortalRole) => {
    if (!session) {
      await login(role);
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
        login,
        loginWithCredentials,
        signup,
        requestPasswordResetOtp,
        verifyResetOtp,
        resetPassword,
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
