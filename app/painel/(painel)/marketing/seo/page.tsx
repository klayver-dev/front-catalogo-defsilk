import { SeoPage } from "@/app/components/admin/marketing/seo-page";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function MarketingSeoPage() {
  return <SeoPage />;
}
