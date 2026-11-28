import { ProductFormPage } from "@/app/components/admin/product-form";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function NewProductPage() {
  return <ProductFormPage productId={null} />;
}
