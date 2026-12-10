/* Contratos da API (back-catalogo). Mantenha em sincronia com os DTOs do backend. */

export type Settings = {
  storeName: string;
  whatsapp: string;
  instagram: string;
  heroTitle: string;
  heroHighlight: string;
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoImageUrl: string;
  googleVerification: string;
  seoIndexable: boolean;
  /* SEO geral e identidade */
  siteUrl: string;
  businessName: string;
  legalName: string;
  logoUrl: string;
  faviconUrl: string;
  language: string;
  region: string;
  /* Compartilhamento (Open Graph) */
  ogTitle: string;
  ogDescription: string;
  /* Empresa local */
  addressStreet: string;
  addressNumber: string;
  addressDistrict: string;
  addressCity: string;
  addressState: string;
  addressPostalCode: string;
  addressCountry: string;
  phone: string;
  openingHours: OpeningHours[];
  serviceArea: string;
  googleBusinessUrl: string;
  localBusinessEnabled: boolean;
  /* Google, Bing e medição */
  ga4Id: string;
  gtmId: string;
  bingVerification: string;
  indexNowEnabled: boolean;
  indexNowKey: string;
  /* Google Shopping */
  merchantEnabled: boolean;
  merchantCenterId: string;
  merchantBrandDefault: string;
  merchantCondition: string;
};

export type Weekday = "Mo" | "Tu" | "We" | "Th" | "Fr" | "Sa" | "Su";
export type OpeningHours = { days: Weekday[]; opens: string; closes: string };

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
  images: { id: string; url: string; alt: string }[];
  video: ProductVideo | null;
  tiers: PriceTier[];
  groups: ProductGroup[];
} & ProductSeo & {
  createdAt: string;
  updatedAt: string;
};

/** SEO individual do produto. Campos vazios usam os dados normais do produto. */
export type ProductSeo = {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  focusKeyword: string;
  relatedTerms: string;
  brand: string;
  gtin: string;
  mpn: string;
  seoIndexable: boolean;
  merchantEnabled: boolean;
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
  images: ({ source: "existing"; id: string; alt?: string } | { source: "upload"; index: number; alt?: string })[];
  video: { type: "url"; url: string } | { type: "file"; source: "existing" | "upload" } | null;
} & Partial<ProductSeo>;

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

/* ---------- Análises de acesso (visitante anônimo; repetições do mesmo visitante contam uma vez) ---------- */

export type AnalyticsTotals = {
  visitors: number;
  sessions: number;
  pageViews: number;
  productVisitors: number;
  cartVisitors: number;
  whatsappVisitors: number;
  returning: number;
};

export type InterestedVisitor = {
  visitorId: string;
  firstSeen: string;
  lastSeen: string;
  sessions: number;
  productViews: number;
  products: number;
  carts: number;
  whatsapp: number;
  source: string;
  device: string;
  os: string;
  quoteId: string | null;
  quoteNumber: number | null;
  quoteClient: string | null;
  score: number;
  interests: { productId: string; name: string; views: number }[];
};

export type AnalyticsReport = {
  days: number;
  generatedAt: string;
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
  daily: { day: string; visitors: number }[];
  hours: { hour: number; visitors: number }[];
  /** [diaDaSemana 0=domingo][hora 0-23] = visitantes únicos */
  heatmap: number[][];
  sources: { source: string; visitors: number; sessions: number; whatsapp: number }[];
  devices: { device: string; visitors: number }[];
  systems: { os: string; browser: string; visitors: number }[];
  products: { id: string; name: string; imageUrl: string | null; visitors: number; views: number; carts: number; whatsapp: number }[];
  searches: { term: string; visitors: number }[];
  visitors: InterestedVisitor[];
};

export type QuoteJourney = {
  visitors: number;
  /** "device|os|browser" */
  devices: string[];
  sources: string[];
  products: { productId: string; name: string; views: number; lastSeen: string }[];
  events: {
    type: "PAGE_VIEW" | "PRODUCT_VIEW" | "SEARCH" | "ADD_TO_CART" | "WHATSAPP_CLICK" | "QUOTE_VIEW";
    path: string;
    term: string | null;
    source: string;
    device: string;
    os: string;
    browser: string;
    createdAt: string;
    product: { id: string; name: string } | null;
  }[];
};

/** Página de clientes interessados (GET /admin/analytics/visitors). */
export type InterestedVisitorsPage = {
  items: InterestedVisitor[];
  total: number;
  page: number;
  pageSize: number;
};

/* ---------- Marketing / SEO ---------- */

export type SeoIssue = { code: string; level: "error" | "warning" | "info"; message: string };

export type SeoDiagnostics = {
  summary: { total: number; ok: number; warnings: number; errors: number; merchantEnabled: number; merchantEligible: number };
  products: {
    id: string;
    name: string;
    slug: string;
    active: boolean;
    seoIndexable: boolean;
    merchantEnabled: boolean;
    score: number;
    issues: SeoIssue[];
    merchant: { eligible: boolean; issues: SeoIssue[] };
  }[];
};

export type Redirect = { id: string; fromPath: string; toPath: string; hits: number; createdAt: string; updatedAt: string };
