"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { toast } from "react-toastify";
import { catalogService } from "@/app/services/catalog.service";
import { describeChange, reconcileCart } from "@/lib/cart-sync";
import { useCartStore } from "@/store/cart.store";
import { catalogKeys } from "./use-catalog";

/**
 * Mantém o carrinho fiel ao catálogo: confere ao carregar a página, quando o visitante volta para a aba
 * e antes de finalizar. Devolve `sync()`, que resolve `true` se nada mudou (pode seguir para o WhatsApp).
 */
export function useCartSync() {
  const queryClient = useQueryClient();

  const sync = useCallback(async () => {
    if (!useCartStore.getState().items.length) return true;

    let products;
    try {
      // Sempre busca de novo: preço e disponibilidade podem ter mudado desde a última visita.
      products = await queryClient.fetchQuery({ queryKey: catalogKeys.products, queryFn: catalogService.products, staleTime: 0 });
    } catch {
      return true; // sem conexão com a API: não trava o pedido, a loja confere no WhatsApp
    }

    const { items, changes, changed } = reconcileCart(useCartStore.getState().items, products);
    if (changed) useCartStore.getState().replaceItems(items);
    if (!changes.length) return true;

    toast.warning(
      <div>
        <strong>Seu carrinho foi atualizado</strong>
        <ul className="m-0 mt-1 list-disc pl-4 font-normal">
          {changes.map((change, i) => (
            <li key={i}>{describeChange(change)}</li>
          ))}
        </ul>
      </div>,
      { autoClose: 8000, toastId: "cart-sync" },
    );
    return false;
  }, [queryClient]);

  useEffect(() => {
    const store = useCartStore.persist;
    // O carrinho é reidratado do localStorage depois da montagem: espera terminar antes de conferir.
    const unsubscribe = store.hasHydrated() ? (void sync(), undefined) : store.onFinishHydration(() => void sync());

    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      unsubscribe?.();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [sync]);

  return sync;
}
