import { create } from "zustand";

import { api } from "@/lib/api";
import type { AuthUser } from "@/types";

type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
  check: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const message = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",
  error: null,

  check: async () => {
    set({ status: "loading" });
    try {
      const user = await api.auth.me();
      set({ user, status: "authenticated", error: null });
    } catch {
      set({ user: null, status: "unauthenticated" });
    }
  },

  login: async (email, password) => {
    set({ status: "loading", error: null });
    try {
      const user = await api.auth.login(email, password);
      set({ user, status: "authenticated" });
      return true;
    } catch (error) {
      set({ status: "unauthenticated", error: message(error) });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ status: "loading", error: null });
    try {
      const user = await api.auth.register(name, email, password);
      set({ user, status: "authenticated" });
      return true;
    } catch (error) {
      set({ status: "unauthenticated", error: message(error) });
      return false;
    }
  },

  logout: async () => {
    await api.auth.logout().catch(() => undefined);
    set({ user: null, status: "unauthenticated" });
  },

  clearError: () => set({ error: null }),
}));

// Any 401 from a data request expires the local session.
if (typeof window !== "undefined") {
  window.addEventListener("auth:unauthorized", () => {
    useAuthStore.setState({ user: null, status: "unauthenticated" });
  });
}
