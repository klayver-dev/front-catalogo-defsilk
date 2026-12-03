import { ProductsList } from "@/app/components/admin/products-list";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function AdminProductsPage() {
  return <ProductsList />;
}
