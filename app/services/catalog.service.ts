import { request } from "@/lib/api";
import type { Category, Product, Settings } from "@/types/api";

/** Endpoints públicos do catálogo (sem autenticação). */
export const catalogService = {
  // Sem cache do navegador: uma alteração feita no painel aparece no próximo carregamento.
  settings: () => request<Settings>("/settings", { cache: "no-store" }),
  categories: () => request<Category[]>("/categories"),
  products: () => request<Product[]>("/products"),
  product: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
};
