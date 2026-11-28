/* Regras de exibição do catálogo (portadas de front-puro/js/store.js). */
import type { Product } from "@/types/api";

export const MAX_PHOTOS = 3;

export const brl = (value: number) =>
  Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

type PricedProduct = Pick<Product, "tiers" | "groups">;

export function minPrice(product: PricedProduct) {
  return product.tiers.length ? Math.min(...product.tiers.map(tier => tier.price)) : 0;
}

export function hasVariations(product: { tiers: unknown[]; groups: { options: unknown[] }[] }) {
  return product.tiers.length > 1 || product.groups.some(group => group.options.length > 1);
}

/** Preço final = preço da quantidade + soma dos adicionais das opções escolhidas. */
export function calcPrice(product: PricedProduct, tierIndex: number, chosen: Record<string, string>) {
  const tier = product.tiers[tierIndex] ?? product.tiers[0] ?? { price: 0, quantity: 0 };
  const extra = product.groups.reduce((sum, group) => {
    const option = group.options.find(item => item.id === chosen[group.id]) ?? group.options[0];
    return sum + (option?.extraPrice ?? 0);
  }, 0);
  return { price: tier.price + extra, qty: tier.quantity };
}

export function waLink(number: string, text: string) {
  return `https://wa.me/${String(number).replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

/** Converte link do YouTube em embed; null se não for YouTube. */
export function youtubeEmbed(url: string) {
  const match = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}?rel=0&playsinline=1` : null;
}

/** Imagem provisória para produto sem foto (mesmo desenho do protótipo). */
export function placeholderImg(title: string, hue = 150) {
  const text = String(title || "").replace(/[<&>"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="hsl(${hue} 22% 88%)"/><g transform="rotate(-8 300 300)"><rect x="185" y="120" width="230" height="340" rx="22" fill="hsl(${hue} 45% 32%)"/><text x="300" y="320" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="44" fill="#fff">Déf</text></g><text x="300" y="560" text-anchor="middle" font-family="Arial" font-size="22" fill="hsl(${hue} 45% 32%)">${text}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const coverImage = (product: Pick<Product, "images" | "name">) =>
  product.images[0]?.url || placeholderImg(product.name);
