import { request } from "@/lib/api";
import { authRequest } from "@/lib/auth-client";
import type { PublicQuote, QuoteDetail, QuoteDraftPayload, QuoteSummary } from "@/types/api";

const id = (value: string) => encodeURIComponent(value);

/** Orçamentos no painel (autenticado). */
export const quoteAdminService = {
  list: () => authRequest<QuoteSummary[]>("/admin/quotes"),
  get: (quoteId: string) => authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}`),
  create: (payload: QuoteDraftPayload) => authRequest<QuoteDetail>("/admin/quotes", { method: "POST", json: payload }),
  saveDraft: (quoteId: string, payload: QuoteDraftPayload) =>
    authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}/draft`, { method: "PUT", json: payload }),
  discardDraft: (quoteId: string) => authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}/draft`, { method: "DELETE" }),
  publish: (quoteId: string) => authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}/publish`, { method: "POST" }),
  createVersion: (quoteId: string) => authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}/versions`, { method: "POST" }),
  duplicate: (quoteId: string) => authRequest<QuoteDetail>(`/admin/quotes/${id(quoteId)}/duplicate`, { method: "POST" }),
  remove: (quoteId: string) => authRequest<void>(`/admin/quotes/${id(quoteId)}`, { method: "DELETE" }),
};

/** Link público do cliente (sem login). */
export const quotePublicService = {
  get: (token: string) => request<PublicQuote>(`/quotes/${id(token)}`, { cache: "no-store" }),
  registerView: (token: string, visitId: string) =>
    request<{ counted: boolean }>(`/quotes/${id(token)}/views`, { method: "POST", json: { visitId } }),
  accept: (token: string, name: string) => request<PublicQuote>(`/quotes/${id(token)}/accept`, { method: "POST", json: { name } }),
  reject: (token: string, reason: string) =>
    request<PublicQuote>(`/quotes/${id(token)}/reject`, { method: "POST", json: { reason } }),
};
