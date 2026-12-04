import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicQuoteView } from "@/app/components/quote/public-quote-view";

export const metadata: Metadata = {
  title: "Orçamento | Defsilk Embalagens",
  // Link privado: não deve aparecer em buscadores nem vazar o token em outros sites.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PublicQuotePage() {
  return (
    <Suspense>
      <PublicQuoteView />
    </Suspense>
  );
}
