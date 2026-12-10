import { ConversationsPage } from "@/app/components/admin/conversations/conversations-page";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function ConversasPage() {
  return <ConversationsPage />;
}
