/* Dados de SEO lidos no servidor (metadados, robots e sitemap). Cache de 5 minutos:
   uma alteração feita em Configurações aparece no Google/WhatsApp em até 5 min. */
import { cacheLife } from "next/cache";
import type { Product, Settings } from "@/types/api";
import { API_URL } from "./api";

/** Endereço público do catálogo (para links absolutos no sitemap e nas prévias). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

/** No servidor a API pode ter outro endereço (ex.: rede interna do Docker). */
const SERVER_API_URL = (process.env.API_INTERNAL_URL ?? API_URL).replace(/\/$/, "");

/* Cache de 5 min para respostas válidas. Se a API falhar (queda, ou build sem acesso à API),
   o "sem dados" fica no cache só alguns segundos — não horas. 404 é resposta válida (null). */
const FAILED = Symbol("failed");

async function get<T>(path: string): Promise<T | null | typeof FAILED> {
  try {
    const response = await fetch(`${SERVER_API_URL}${path}`);
    if (response.status === 404) return null;
    return response.ok ? ((await response.json()) as T) : FAILED;
  } catch {
    return FAILED;
  }
}

function settle<T>(value: T | typeof FAILED, fallback: T): T {
  if (value !== FAILED) {
    cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
    return value;
  }
  cacheLife({ stale: 30, revalidate: 30, expire: 300 }); // tenta de novo em 30 s
  return fallback;
}

export async function getSiteSettings() {
  "use cache";
  return settle(await get<Settings>("/settings"), null);
}

export async function getPublicProducts() {
  "use cache";
  return settle(await get<Product[]>("/products"), null) ?? [];
}

export async function getPublicProduct(id: string) {
  "use cache";
  return settle(await get<Product>(`/products/${encodeURIComponent(id)}`), null);
}

/** Endereço oficial: o cadastrado em Marketing → SEO; senão o da variável de ambiente. */
export function siteUrlOf(settings: Settings | null) {
  return (settings?.siteUrl || SITE_URL).replace(/\/$/, "");
}

export function seoTexts(settings: Settings | null) {
  const store = settings?.businessName || settings?.storeName || "Defsilk Embalagens";
  return {
    store,
    siteUrl: siteUrlOf(settings),
    ogTitle: settings?.ogTitle || "",
    ogDescription: settings?.ogDescription || "",
    bing: settings?.bingVerification || undefined,
    favicon: settings?.faviconUrl || undefined,
    language: settings?.language || "pt-BR",
    ga4Id: settings?.ga4Id || "",
    gtmId: settings?.gtmId || "",
    title: settings?.seoTitle || `${store} | Embalagens personalizadas`,
    description:
      settings?.seoDescription ||
      `Catálogo de embalagens personalizadas ${store}: sacolas, caixas e tags com a sua marca. Escolha os produtos e finalize o pedido pelo WhatsApp.`,
    keywords: (settings?.seoKeywords ?? "").split(",").map(word => word.trim()).filter(Boolean),
    image: settings?.seoImageUrl || undefined,
    verification: settings?.googleVerification || undefined,
    indexable: settings?.seoIndexable ?? true,
  };
}
