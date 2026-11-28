import { create } from "zustand";
import type { Admin } from "@/types/api";

export type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

type AuthState = {
  status: AuthStatus;
  admin: Admin | null;
  /** Access token só em memória: some ao recarregar e é recuperado via refresh (cookie HttpOnly). */
  accessToken: string | null;
  expiresAt: number;
  /** Mensagem exibida no login quando a sessão foi encerrada (expirada/revogada). */
  notice: string | null;
  setSession: (session: { admin: Admin; accessToken: string; expiresAt: number }) => void;
  setStatus: (status: AuthStatus) => void;
  clearSession: (notice?: string | null) => void;
  clearNotice: () => void;
};

export const useAuthStore = create<AuthState>()(set => ({
  status: "idle",
  admin: null,
  accessToken: null,
  expiresAt: 0,
  notice: null,
  setSession: ({ admin, accessToken, expiresAt }) =>
    set({ status: "authenticated", admin, accessToken, expiresAt, notice: null }),
  setStatus: status => set({ status }),
  clearSession: (notice = null) =>
    set({ status: "unauthenticated", admin: null, accessToken: null, expiresAt: 0, notice }),
  clearNotice: () => set({ notice: null }),
}));
