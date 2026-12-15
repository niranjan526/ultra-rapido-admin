import React, { createContext, useContext, useState } from 'react';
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
  isAuthenticated: boolean;
  login: (role: PortalRole, email?: string) => void;
  loginWithCredentials: (payload: LoginPayload) => Promise<AuthActionResult<PortalSession>>;
  signup: (payload: SignupPayload) => Promise<AuthActionResult<AuthUserRecord>>;
  requestPasswordResetOtp: (
    identifier: string
  ) => Promise<AuthActionResult<{ devOtpPreview: string; maskedTarget: string }>>;
  verifyResetOtp: (identifier: string, otp: string) => Promise<AuthActionResult>;
  resetPassword: (payload: ResetPasswordPayload) => Promise<AuthActionResult>;
  switchRole: (role: PortalRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<PortalSession | null>(() =>
    authService.getStoredSession()
  );

  const login = (role: PortalRole, email?: string) => {
    const next = authService.loginDemo(role, email);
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

  const switchRole = (role: PortalRole) => {
    if (!session) {
      login(role);
      return;
    }
    const updated: PortalSession = {
      ...session,
      role,
    };
    authService.persistSession(updated);
    setSession(updated);
  };

  const logout = () => {
    authService.logout();
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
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
