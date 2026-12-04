import { QuotesList } from "@/app/components/admin/quotes/quotes-list";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function QuotesPage() {
  return <QuotesList />;
}
