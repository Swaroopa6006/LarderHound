import React, { createContext, useCallback, useContext, useState } from 'react';
import { api, setAuthToken } from '../lib/api.ts';
import type { User } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  claimAdmin: (password: string) => Promise<User>;
  loginAdmin: (passcode: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.register({ name, email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const claimAdmin = useCallback(async (password: string) => {
    const res = await api.adminClaimPasscode(password);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginAdmin = useCallback(async (passcode: string) => {
    const res = await api.adminLogin(passcode);
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        claimAdmin,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
