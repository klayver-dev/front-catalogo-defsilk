import { Suspense } from "react";
import { getSiteSettings, seoTexts } from "@/lib/seo";
import { jsonLdString, siteJsonLd } from "@/lib/structured-data";
import { CatalogView } from "./components/catalog/catalog-view";

/** Dados da empresa e do site (Schema.org) para o Google entender quem é a loja. */
async function SiteStructuredData() {
  const settings = await getSiteSettings();
  if (!settings) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(siteJsonLd(settings, seoTexts(settings).siteUrl)) }} />;
}

export default function HomePage() {
  // useSearchParams (categoria/busca na URL) exige Suspense com Cache Components.
  return (
    <>
      <Suspense fallback={null}>
        <SiteStructuredData />
      </Suspense>
      <Suspense>
        <CatalogView />
      </Suspense>
    </>
  );
}
