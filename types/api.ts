/* Contratos da API (back-catalogo). Mantenha em sincronia com os DTOs do backend. */

export type Settings = {
  storeName: string;
  whatsapp: string;
  instagram: string;
  heroTitle: string;
  heroHighlight: string;
};

export type Category = {
  id: string;
  name: string;
  position: number;
};

export type AdminCategory = Category & { productCount: number };

export type ProductVideo = { type: "url"; url: string } | { type: "file"; url: string; name: string | null };

export type ProductOption = { id: string; label: string; extraPrice: number };
export type ProductGroup = { id: string; name: string; options: ProductOption[] };
export type PriceTier = { id: string; quantity: number; price: number };

export type Product = {
  id: string;
  name: string;
  categoryId: string;
  category: { id: string; name: string };
  dimension: string;
  leadTime: string;
  description: string;
  active: boolean;
  images: { id: string; url: string }[];
  video: ProductVideo | null;
  tiers: PriceTier[];
  groups: ProductGroup[];
  createdAt: string;
  updatedAt: string;
};

export type Admin = { id: string; name: string; email: string };

export type AuthResponse = {
  admin: Admin;
  accessToken: string;
  accessTokenExpiresAt: string;
};

/** Corpo do campo `data` enviado em POST/PUT /admin/products. */
export type ProductPayload = {
  name: string;
  categoryId: string;
  dimension: string;
  leadTime: string;
  description: string;
  active: boolean;
  tiers: { quantity: number; price: number }[];
  groups: { name: string; options: { label: string; extraPrice: number }[] }[];
  images: ({ source: "existing"; id: string } | { source: "upload"; index: number })[];
  video: { type: "url"; url: string } | { type: "file"; source: "existing" | "upload" } | null;
};

export type ApiErrorBody = {
  message?: string;
  code?: string;
  issues?: { path: string; message: string }[];
};

export type AdminUser = Admin & { createdAt: string };
