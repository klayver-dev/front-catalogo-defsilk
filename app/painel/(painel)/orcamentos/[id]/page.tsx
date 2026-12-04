import { QuoteDetailsRoute } from "@/app/components/admin/quotes/quote-routes";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function QuoteDetailsPage() {
  return <QuoteDetailsRoute />;
}
