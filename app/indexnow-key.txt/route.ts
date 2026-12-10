import { API_URL } from "@/lib/api";

/** Chave pública do IndexNow: prova aos buscadores que o site é nosso. Só existe com o IndexNow ligado. */
const SERVER_API_URL = (process.env.API_INTERNAL_URL ?? API_URL).replace(/\/$/, "");

export async function GET() {
  try {
    const response = await fetch(`${SERVER_API_URL}/seo/indexnow-key`, { cache: "no-store" });
    if (!response.ok) return new Response("Not found", { status: 404 });
    return new Response(await response.text(), { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
