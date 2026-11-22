"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { apiClient } from "@/lib/api";

const AuthContext = createContext({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiClient("/api/v1/auth/me");
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password, remember = false) => {
    const data = await apiClient("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, remember }),
    });
    await refreshUser();
    return data;
  };

  const register = async (formData) => {
    const data = await apiClient("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(formData),
    });
    // If citizen, refreshUser activates session immediately
    if (formData.role === "citizen") {
      await refreshUser();
    }
    return data;
  };

  const logout = async () => {
    try {
      await apiClient("/api/v1/auth/logout", { method: "POST" });
    } catch {}
    setUser(null);
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function usePermission(permission) {
  const { user } = useAuth();
  if (!user || !user.permissions) return false;
  return user.permissions.includes(permission);
}

export function RequirePermission({ permission, children, fallback = null }) {
  const hasPerm = usePermission(permission);
  if (!hasPerm) return fallback;
  return <>{children}</>;
}
