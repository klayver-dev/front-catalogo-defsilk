"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { currentProductId, track, trackingDisabled } from "@/lib/tracker";

/** Registra as páginas abertas e os cliques no WhatsApp em todo o site público. */
export function SiteTracker() {
  const pathname = usePathname();
  const params = useSearchParams();
  const fromPanel = params.get("painel") === "1";

  useEffect(() => {
    if (trackingDisabled() || fromPanel) return;
    track("PAGE_VIEW");
    // PRODUCT_VIEW sai da própria página do produto (o endereço usa o slug, não o id).
    const quote = pathname.match(/^\/orcamento\/([^/]+)/);
    if (quote) track("QUOTE_VIEW", { quoteToken: decodeURIComponent(quote[1]) });
  }, [pathname, fromPanel]);

  // Qualquer link para o WhatsApp (botão flutuante, carrinho, produto, rodapé...).
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href") ?? "";
      if (/wa\.me|whatsapp\.com/i.test(href)) track("WHATSAPP_CLICK", { productId: currentProductId() });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
