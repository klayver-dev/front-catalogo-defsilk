import { SharingPage } from "@/app/components/admin/marketing/sharing-page";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function MarketingSharingPage() {
  return <SharingPage />;
}
