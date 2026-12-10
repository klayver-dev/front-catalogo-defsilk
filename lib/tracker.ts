/* Rastreamento anônimo do catálogo.
   - visitorId aleatório guardado no navegador: o mesmo cliente voltando conta como 1 visitante;
   - origem (Instagram, WhatsApp, Google...) lida só na primeira página da sessão;
   - nada é enviado a partir do painel nem de navegadores marcados como "da loja". */
import { API_URL } from "./api";

export type TrackType = "PAGE_VIEW" | "PRODUCT_VIEW" | "SEARCH" | "ADD_TO_CART" | "WHATSAPP_CLICK" | "QUOTE_VIEW";

const VISITOR_KEY = "defsilk:visitor";
const SESSION_KEY = "defsilk:session";
const LANDING_KEY = "defsilk:landing";
/** Marcado ao entrar no painel: os acessos do próprio vendedor não entram nos relatórios. */
export const NO_TRACK_KEY = "defsilk:no-track";
const SESSION_IDLE = 30 * 60 * 1000;

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

function storage(kind: "local" | "session") {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function visitorId() {
  const store = storage("local");
  let id = store?.getItem(VISITOR_KEY);
  if (!id) {
    id = randomId();
    store?.setItem(VISITOR_KEY, id);
  }
  return id;
}

/** Sessão = sequência de acessos com no máximo 30 min de intervalo. */
function sessionId() {
  const store = storage("local");
  const now = Date.now();
  const saved = store?.getItem(SESSION_KEY);
  const [id, last] = saved ? saved.split("|") : [];
  const current = id && now - Number(last) < SESSION_IDLE ? id : randomId();
  store?.setItem(SESSION_KEY, `${current}|${now}`);
  if (current !== id) storage("session")?.removeItem(LANDING_KEY);
  return current;
}

/** Origem guardada na primeira página da sessão (as páginas seguintes têm o próprio site como referrer). */
function landing() {
  const store = storage("session");
  const saved = store?.getItem(LANDING_KEY);
  if (saved) return JSON.parse(saved) as { referrer: string; utmSource: string; utmCampaign: string };

  const url = new URL(window.location.href);
  const ref = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : "";
  const data = {
    referrer: ref,
    utmSource: url.searchParams.get("utm_source") ?? url.searchParams.get("ref") ?? url.searchParams.get("origem") ?? "",
    utmCampaign: url.searchParams.get("utm_campaign") ?? "",
  };
  store?.setItem(LANDING_KEY, JSON.stringify(data));
  return data;
}

export function trackingDisabled() {
  if (typeof window === "undefined") return true;
  if (window.location.pathname.startsWith("/painel")) return true;
  return storage("local")?.getItem(NO_TRACK_KEY) === "1";
}

/** Evita mandar o mesmo evento duas vezes seguidas (efeito duplo do React, clique duplo...). */
const recent = new Map<string, number>();

/* Mesmos eventos para o Google Analytics 4 / Tag Manager (quando configurados): um rastreador só, nada em dobro. */
const GOOGLE_EVENT: Partial<Record<TrackType, string>> = {
  PRODUCT_VIEW: "view_item",
  ADD_TO_CART: "add_to_cart",
  SEARCH: "search",
  WHATSAPP_CLICK: "generate_lead",
};

type GoogleWindow = Window & { gtag?: (...args: unknown[]) => void; __defsilkTags?: boolean };

function toGoogle(type: TrackType, data: { productId?: string; term?: string }) {
  const w = window as GoogleWindow;
  const event = GOOGLE_EVENT[type];
  if (!event || !w.__defsilkTags || !w.gtag) return;
  const product = data.productId ? { items: [{ item_id: data.productId, item_name: pageProduct?.id === data.productId ? pageProduct.name : undefined }] } : {};
  w.gtag("event", event, type === "SEARCH" ? { search_term: data.term } : { currency: "BRL", ...product });
}

/** Produto aberto na página atual (o endereço usa o slug; o id vem dos dados carregados). */
let pageProduct: { id: string; name: string; path: string } | null = null;
export function setPageProduct(product: { id: string; name: string } | null) {
  pageProduct = product ? { ...product, path: window.location.pathname } : null;
}

export function track(type: TrackType, data: { productId?: string; quoteToken?: string; term?: string } = {}) {
  if (trackingDisabled()) return;
  const key = `${type}|${window.location.pathname}|${data.productId ?? ""}|${data.term ?? ""}`;
  const now = Date.now();
  if (now - (recent.get(key) ?? 0) < 3000) return;
  recent.set(key, now);
  toGoogle(type, data);
  try {
    const body = JSON.stringify({
      visitorId: visitorId(),
      sessionId: sessionId(),
      type,
      path: window.location.pathname,
      ...landing(),
      ...data,
    });
    const url = `${API_URL}/track`;
    // sendBeacon sobrevive à troca de página (ex.: clique que abre o WhatsApp).
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }))) return;
    void fetch(url, { method: "POST", body, headers: { "Content-Type": "text/plain" }, keepalive: true }).catch(() => undefined);
  } catch {
    // rastreamento nunca atrapalha a navegação
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Produto da página atual (para ligar o clique no WhatsApp ao produto). */
export function currentProductId() {
  if (pageProduct && pageProduct.path === window.location.pathname) return pageProduct.id;
  const match = window.location.pathname.match(/^\/produto\/([^/]+)/);
  return match && UUID.test(match[1]) ? match[1] : undefined;
}

/** Link rastreável para colocar na bio, status do WhatsApp, anúncio... */
export function trackedLink(base: string, source: string, campaign = "") {
  const url = new URL(base);
  url.searchParams.set("utm_source", source);
  if (campaign) url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}
