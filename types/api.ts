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

/* ---------- Orçamentos (valores sempre em centavos; datas de calendário em YYYY-MM-DD) ---------- */

export type QuoteStatus = "DRAFT" | "SENT" | "VIEWED" | "ACCEPTED" | "REJECTED" | "EXPIRED";
export type QuoteVersionStatus = "DRAFT" | "PUBLISHED" | "SUPERSEDED";
export type QuoteDiscountType = "FIXED" | "PERCENT";
export type QuoteEventType =
  | "CREATED"
  | "UPDATED"
  | "ITEM_ADDED"
  | "ITEM_REMOVED"
  | "PUBLISHED"
  | "VIEWED"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED"
  | "VERSION_CREATED"
  | "VERSION_PUBLISHED"
  | "VERSION_DISCARDED"
  | "DUPLICATED";

export type QuoteItem = {
  id: string;
  productId: string | null;
  name: string;
  description: string;
  unitLabel: string;
  imageUrl: string | null;
  quantity: number;
  unitPriceCents: number;
  discountCents: number;
  totalCents: number;
};

export type QuoteTotals = { subtotalCents: number; itemsDiscountCents: number; discountCents: number; totalCents: number };

/** Dados exibidos de uma versão (comum ao painel, à página pública e ao PDF). */
export type QuoteContent = QuoteTotals & {
  client: string;
  title: string;
  description: string;
  issueDate: string;
  validUntil: string;
  deliveryTime: string;
  paymentTerms: string;
  notes: string;
  discountType: QuoteDiscountType;
  /** Centavos (FIXED) ou pontos-base (PERCENT: 1250 = 12,50%). */
  discountValue: number;
  items: Omit<QuoteItem, "id" | "productId">[];
};

export type QuoteVersion = Omit<QuoteContent, "items"> & {
  id: string;
  version: number;
  status: QuoteVersionStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: QuoteItem[];
};

export type QuoteSummary = {
  id: string;
  number: number;
  status: QuoteStatus;
  client: string;
  title: string;
  totalCents: number;
  issueDate: string;
  validUntil: string;
  activeVersion: number | null;
  draftVersion: number | null;
  publicToken: string | null;
  publishedAt: string | null;
  viewCount: number;
  firstViewedAt: string | null;
  lastViewedAt: string | null;
  decidedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type QuoteEvent = { id: string; type: QuoteEventType; description: string; version: number | null; createdAt: string };

export type QuoteDetail = QuoteSummary & {
  decisionName: string | null;
  decisionReason: string | null;
  /** Da mais nova para a mais antiga. */
  versions: QuoteVersion[];
  /** Da mais recente para a mais antiga. */
  events: QuoteEvent[];
};

export type PublicQuote = QuoteContent & {
  number: number;
  version: number;
  status: "OPEN" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  publishedAt: string | null;
  decision: { at: string; name: string | null } | null;
};

/** Corpo de POST /admin/quotes e PUT /admin/quotes/:id/draft. Totais são calculados pela API. */
export type QuoteDraftPayload = {
  client: string;
  title: string;
  description: string;
  issueDate: string;
  validUntil: string;
  deliveryTime: string;
  paymentTerms: string;
  notes: string;
  discountType: QuoteDiscountType;
  discountValue: number;
  items: {
    id?: string;
    productId?: string;
    name: string;
    description: string;
    unitLabel: string;
    quantity: number;
    unitPriceCents: number;
    discountCents: number;
  }[];
};
