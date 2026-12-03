import { ApiError, request } from "@/lib/api";
import { mockCategories, mockProducts, mockSettings } from "@/mock/catalog";
import type { Category, Product, Settings } from "@/types/api";

/**
 * Catálogo simulado (pasta /mock): ligado por padrão em `next dev`, porque a API bloqueia o localhost por CORS.
 * Para usar a API de verdade no dev, defina NEXT_PUBLIC_USE_MOCK=false. Em produção nunca é usado.
 */
const USE_MOCK = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_MOCK !== "false";

const mock = <T,>(value: T) => new Promise<T>(resolve => setTimeout(() => resolve(structuredClone(value)), 250));

/** Endpoints públicos do catálogo (sem autenticação). */
export const catalogService = USE_MOCK
  ? {
      settings: () => mock<Settings>(mockSettings),
      categories: () => mock<Category[]>(mockCategories),
      products: () => mock<Product[]>(mockProducts),
      product: async (id: string) => {
        const product = mockProducts.find(p => p.id === id);
        if (!product) throw new ApiError(404, { message: "Produto não encontrado." });
        return mock<Product>(product);
      },
    }
  : {
      settings: () => request<Settings>("/settings"),
      categories: () => request<Category[]>("/categories"),
      products: () => request<Product[]>("/products"),
      product: (id: string) => request<Product>(`/products/${encodeURIComponent(id)}`),
    };
