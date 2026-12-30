import React, { createContext, useContext, useEffect, useState } from "react";
import { apiRequest, getAuthToken, setAuthToken } from "../api/client";
import type { AuthUser } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  loginWithPin: (mobile: string, pin: string) => Promise<AuthUser>;
  loginWithOtp: (mobile: string, otp: string) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest<AuthUser>("/api/v1/auth/me")
      .then(setUser)
      .catch(() => setAuthToken(null))
      .finally(() => setLoading(false));
  }, []);

  const loginWithPin = async (mobile: string, pin: string) => {
    const res = await apiRequest<{ access_token: string; user: AuthUser }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ mobile, pin }),
    });
    setAuthToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const loginWithOtp = async (mobile: string, otp: string) => {
    const res = await apiRequest<{ access_token: string; user: AuthUser }>("/api/v1/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ mobile, otp }),
    });
    setAuthToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const refreshUser = async () => {
    const fresh = await apiRequest<AuthUser>("/api/v1/auth/me", { bypassCache: true });
    setUser(fresh);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithPin, loginWithOtp, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
