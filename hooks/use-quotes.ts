import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { quoteAdminService, quotePublicService } from "@/app/services/quote.service";
import { useAuthStore } from "@/store/auth.store";
import type { PublicQuote, QuoteDetail, QuoteDraftPayload } from "@/types/api";

export const quoteKeys = {
  all: ["admin", "quotes"] as const,
  detail: (id: string) => ["admin", "quotes", id] as const,
  public: (token: string) => ["public-quote", token] as const,
};

const useIsAuthenticated = () => useAuthStore(state => state.status === "authenticated");

export function useQuotes() {
  return useQuery({ queryKey: quoteKeys.all, queryFn: quoteAdminService.list, enabled: useIsAuthenticated(), staleTime: 0 });
}

export function useQuote(id: string | null) {
  return useQuery({
    queryKey: quoteKeys.detail(id ?? ""),
    queryFn: () => quoteAdminService.get(id!),
    enabled: useIsAuthenticated() && Boolean(id),
    staleTime: 0,
  });
}

/** Toda ação devolve o orçamento atualizado: grava no cache do detalhe e marca a lista para recarregar. */
function useQuoteAction<TVariables>(action: (variables: TVariables) => Promise<QuoteDetail>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: quote => {
      queryClient.setQueryData(quoteKeys.detail(quote.id), quote);
      void queryClient.invalidateQueries({ queryKey: quoteKeys.all, exact: true });
    },
  });
}

export const useCreateQuote = () => useQuoteAction((payload: QuoteDraftPayload) => quoteAdminService.create(payload));
export const useSaveQuoteDraft = () =>
  useQuoteAction(({ id, payload }: { id: string; payload: QuoteDraftPayload }) => quoteAdminService.saveDraft(id, payload));
export const usePublishQuote = () => useQuoteAction((id: string) => quoteAdminService.publish(id));
export const useCreateQuoteVersion = () => useQuoteAction((id: string) => quoteAdminService.createVersion(id));
export const useDiscardQuoteDraft = () => useQuoteAction((id: string) => quoteAdminService.discardDraft(id));
export const useDuplicateQuote = () => useQuoteAction((id: string) => quoteAdminService.duplicate(id));

export function useDeleteQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: quoteAdminService.remove,
    onSuccess: (_result, id) => {
      queryClient.removeQueries({ queryKey: quoteKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: quoteKeys.all, exact: true });
    },
  });
}

/* ---------- Página pública ---------- */

export function usePublicQuote(token: string) {
  return useQuery({ queryKey: quoteKeys.public(token), queryFn: () => quotePublicService.get(token), staleTime: 0, retry: false });
}

export function useQuoteDecision(token: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (decision: { accept: true; name: string } | { accept: false; reason: string }) =>
      decision.accept ? quotePublicService.accept(token, decision.name) : quotePublicService.reject(token, decision.reason),
    onSuccess: (quote: PublicQuote) => queryClient.setQueryData(quoteKeys.public(token), quote),
  });
}
