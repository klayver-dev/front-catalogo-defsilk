"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { getQueryClient } from "@/lib/query-client";
import { useCartStore } from "@/store/cart.store";

export function AppProviders({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  // Carrinho salvo no navegador: reidrata só no cliente para não divergir do HTML do servidor.
  useEffect(() => {
    void useCartStore.persist.rehydrate();
  }, []);

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
