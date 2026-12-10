import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime.js";

import { AuthResponse } from "../../lib/api/auth-api.js";

export const TOKEN_KEY = "auth_token";
export const USER_KEY = "user_data";

export interface User {
  id: string;
  email: string;
  name: string;
  surname: string;
}

function isTokenExpired(token: string): boolean {
  try {
    const payloadBase64 = token.split(".")[1];
    if (!payloadBase64) return true;

    const base64 = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join(""),
    );

    const { exp } = JSON.parse(jsonPayload);
    if (!exp) return false;

    // Treat token as expired 10 seconds early to prevent mid-request 401 errors
    return Date.now() >= exp * 1000 - 10_000;
  } catch {
    return true;
  }
}

export const sessionManager = {
  // Save authentication data
  setAuth: (authData: AuthResponse, userData?: Partial<User>) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(TOKEN_KEY, authData.accessToken);
      if (userData) {
        localStorage.setItem(USER_KEY, JSON.stringify(userData));
      }
    }
  },

  // Get stored token (automatically clears storage if expired)
  getToken: (): string | null => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) return null;

      if (isTokenExpired(token)) {
        sessionManager.clearAuth();
        return null;
      }

      return token;
    }
    return null;
  },

  // Get stored user data
  getUser: (): User | null => {
    if (typeof window !== "undefined") {
      const userData = localStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    }
    return null;
  },

  // Check if user is authenticated
  isAuthenticated: (): boolean => {
    return !!sessionManager.getToken();
  },

  // Clear authentication data
  clearAuth: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  },

  // Logout
  logout: (router?: AppRouterInstance) => {
    sessionManager.clearAuth();
    if (router) {
      // Use Next.js router for client-side navigation
      router.push("/");
    } else {
      // Fallback to window.location for non-component usage
      if (typeof window !== "undefined") {
        window.location.href = "/";
      }
    }
  },
};
