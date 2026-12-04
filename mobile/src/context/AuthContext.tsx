import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, loadStoredAuthToken, saveAuthToken } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  initializing: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  claimAdmin: (password: string) => Promise<User>;
  loginAdmin: (passcode: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;
    async function hydrateSession() {
      try {
        const token = await loadStoredAuthToken();
        if (!token) {
          return;
        }
        const me = await api.getMe();
        if (active) {
          setUser(me);
        }
      } catch {
        await saveAuthToken(null);
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    }
    void hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    await saveAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await api.register({ name, email, password });
    await saveAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const claimAdmin = useCallback(async (password: string) => {
    const res = await api.adminClaimPasscode(password);
    await saveAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const loginAdmin = useCallback(async (passcode: string) => {
    const res = await api.adminLogin(passcode);
    await saveAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    await saveAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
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
