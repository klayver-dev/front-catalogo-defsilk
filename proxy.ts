import { NextResponse, type NextRequest } from "next/server";

/* Redirecionamentos 301 antes de renderizar (o Google só entende 301 vindo do servidor):
   1. Links antigos por id (/produto/<uuid>) → endereço amigável (/produto/<slug>).
   2. Endereços cadastrados em Marketing → SEO → Redirecionamentos (e os criados ao mudar o endereço de um produto).
   As respostas da API ficam num cache curto em memória para não consultar a API a cada visita. */

const API = (process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333").replace(/\/$/, "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL = 5 * 60 * 1000;
const MAX = 1000;
const cache = new Map<string, { to: string | null; at: number }>();

async function cached(key: string, load: () => Promise<string | null>) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.to;
  let to: string | null = null;
  try {
    to = await load();
  } catch {
    return null; // API fora do ar: segue para a página normalmente, sem guardar no cache
  }
  if (cache.size >= MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { to, at: Date.now() });
  return to;
}

async function fetchJson<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API}${path}`, { signal: AbortSignal.timeout(2500) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const product = pathname.match(/^\/produto\/([^/]+)\/?$/);
  if (product && UUID.test(product[1])) {
    const slug = await cached(`id:${product[1]}`, async () => (await fetchJson<{ slug?: string }>(`/products/${product[1]}`))?.slug ?? null);
    if (slug) return redirect(request, `/produto/${slug}`);
  }

  const to = await cached(`path:${pathname}`, async () => (await fetchJson<{ toPath: string }>(`/redirects/resolve?path=${encodeURIComponent(pathname)}`))?.toPath ?? null);
  if (to && to !== pathname) return redirect(request, to);

  return NextResponse.next();
}

function redirect(request: NextRequest, to: string) {
  const url = to.startsWith("https://") ? new URL(to) : new URL(to, request.url);
  if (!to.startsWith("https://")) url.search = request.nextUrl.search; // mantém ?utm_source=...
  return NextResponse.redirect(url, 301);
}

export const config = {
  // Só páginas públicas: fora painel, orçamentos, arquivos estáticos e rotas internas.
  matcher: ["/((?!_next/|api/|painel|orcamento/|favicon|icon|apple-icon|logo|sitemap\\.xml|robots\\.txt|indexnow-key\\.txt|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|txt|xml|woff2?)$).+)"],
};
