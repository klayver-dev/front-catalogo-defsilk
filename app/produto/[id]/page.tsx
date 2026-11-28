import { Suspense } from "react";
import { ProductView } from "@/app/components/catalog/product-view";

export const metadata = { title: "Produto — Déf Silk" };

export default function ProductPage() {
  return (
    <Suspense>
      <ProductView />
    </Suspense>
  );
}
