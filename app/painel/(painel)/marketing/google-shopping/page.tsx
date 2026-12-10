import { ShoppingPage } from "@/app/components/admin/marketing/shopping-page";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function MarketingShoppingPage() {
  return <ShoppingPage />;
}
