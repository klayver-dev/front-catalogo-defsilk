import { QuoteEditor } from "@/app/components/admin/quotes/quote-editor";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function NewQuotePage() {
  return <QuoteEditor quoteId={null} />;
}
