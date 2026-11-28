import { Suspense } from "react";
import { CatalogView } from "./components/catalog/catalog-view";

export default function HomePage() {
  // useSearchParams (categoria/busca na URL) exige Suspense com Cache Components.
  return (
    <Suspense>
      <CatalogView />
    </Suspense>
  );
}
