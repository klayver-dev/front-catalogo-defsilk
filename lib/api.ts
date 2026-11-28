import type { ApiErrorBody } from "@/types/api";

/** Única fonte da URL da API. */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  issues: { path: string; message: string }[];

  constructor(status: number, body: ApiErrorBody) {
    super(body.message || "Não foi possível concluir a operação.");
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.issues = body.issues ?? [];
  }
}

/** Mensagem segura para mostrar ao usuário (sem detalhes internos). */
export function errorMessage(error: unknown, fallback = "Algo deu errado. Tente novamente.") {
  if (error instanceof ApiError) return error.status >= 500 ? fallback : error.message;
  if (error instanceof TypeError) return "Sem conexão com o servidor. Verifique sua internet.";
  return fallback;
}

export type RequestOptions = Omit<RequestInit, "body"> & {
  json?: unknown;
  body?: BodyInit;
};

/** fetch com URL base, JSON e erros padronizados. Não lida com autenticação. */
export async function request<T>(path: string, { json, headers, ...init }: RequestOptions = {}): Promise<T> {
  const finalHeaders = new Headers(headers);
  let body = init.body;

  if (json !== undefined) {
    finalHeaders.set("Content-Type", "application/json");
    body = JSON.stringify(json);
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers: finalHeaders, body });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(response.status, errorBody);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
