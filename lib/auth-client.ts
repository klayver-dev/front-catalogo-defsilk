/**
 * Fluxo de sessão do painel, centralizado:
 * - access token em memória (Zustand), refresh token em cookie HttpOnly (inacessível ao JS);
 * - uma única renovação em andamento por vez (requisições concorrentes aguardam a mesma);
 * - requisição recusada com 401 é repetida no máximo uma vez após renovar;
 * - se a renovação falhar, a sessão é encerrada e o guard leva ao login.
 */
import { useAuthStore } from "@/store/auth.store";
import type { AuthResponse } from "@/types/api";
import { ApiError, request, type RequestOptions } from "./api";
import { getQueryClient } from "./query-client";

const CSRF_HEADERS = { "X-CSRF-Protection": "1" };
// Renova um pouco antes de expirar para evitar 401 desnecessários.
const EXPIRY_MARGIN_MS = 30 * 1000;

let refreshPromise: Promise<boolean> | null = null;

function applySession(response: AuthResponse) {
  useAuthStore.getState().setSession({
    admin: response.admin,
    accessToken: response.accessToken,
    expiresAt: Date.parse(response.accessTokenExpiresAt),
  });
}

function endSession(notice: string | null) {
  useAuthStore.getState().clearSession(notice);
  getQueryClient().removeQueries({ queryKey: ["admin"] });
}

export async function login(credentials: { email: string; password: string }) {
  const response = await request<AuthResponse>("/auth/login", {
    method: "POST",
    json: credentials,
    credentials: "include",
  });
  applySession(response);
  return response.admin;
}

/** Renova a sessão usando o cookie. Chamadas simultâneas compartilham a mesma requisição. */
export function refreshSession(): Promise<boolean> {
  refreshPromise ??= (async () => {
    const { status } = useAuthStore.getState();
    if (status !== "authenticated") useAuthStore.getState().setStatus("loading");

    try {
      applySession(
        await request<AuthResponse>("/auth/refresh", {
          method: "POST",
          credentials: "include",
          headers: CSRF_HEADERS,
        }),
      );
      return true;
    } catch (error) {
      const wasAuthenticated = status === "authenticated";
      let notice: string | null = null;

      if (error instanceof ApiError && error.code === "REFRESH_TOKEN_REUSED") {
        notice = "Sua sessão foi encerrada por segurança. Entre novamente.";
      } else if (error instanceof ApiError) {
        notice = wasAuthenticated ? "Sua sessão expirou. Entre novamente." : null;
      } else {
        notice = "Não foi possível conectar ao servidor. Tente novamente.";
      }

      endSession(notice);
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function logout() {
  try {
    await request("/auth/logout", { method: "POST", credentials: "include", headers: CSRF_HEADERS });
  } finally {
    // Mesmo se a rede falhar, o estado local é limpo; o cookie expira/revoga no servidor.
    endSession(null);
  }
}

async function validAccessToken() {
  const { accessToken, expiresAt } = useAuthStore.getState();
  if (accessToken && expiresAt - Date.now() > EXPIRY_MARGIN_MS) return accessToken;
  return (await refreshSession()) ? useAuthStore.getState().accessToken : null;
}

function withToken(options: RequestOptions, token: string): RequestOptions {
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return { ...options, headers };
}

/** Requisição autenticada para as rotas /admin. */
export async function authRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await validAccessToken();

  if (!token) {
    throw new ApiError(401, { message: "Sua sessão expirou. Entre novamente.", code: "SESSION_EXPIRED" });
  }

  try {
    return await request<T>(path, withToken(options, token));
  } catch (error) {
    // 401 vem do middleware de autenticação, antes de qualquer operação: repetir é seguro.
    if (!(error instanceof ApiError) || error.status !== 401) throw error;

    const current = useAuthStore.getState().accessToken;
    const renewed = current && current !== token ? true : await refreshSession();
    const nextToken = useAuthStore.getState().accessToken;

    if (!renewed || !nextToken) throw error;
    return request<T>(path, withToken(options, nextToken));
  }
}
