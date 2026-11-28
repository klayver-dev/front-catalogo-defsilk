import { request } from "@/lib/api";
import type { Category, Product, Settings } from "@/types/api";

/** Endpoints públicos do catálogo (sem autenticação). */
export const catalogService = {
  settings: () => request<Settings>("/settings"),
  categories: () => request<Category[]>("/categories"),
  products: () => request<Product[]>("/products"),
  product: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
};
