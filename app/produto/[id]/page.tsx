import { Suspense } from "react";
import { ProductView } from "@/app/components/catalog/product-view";

export default function ProductPage() {
  return (
    <Suspense>
      <ProductView />
    </Suspense>
  );
}
