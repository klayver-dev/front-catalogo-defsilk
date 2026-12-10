import type { MetadataRoute } from "next";
import { getSiteSettings, seoTexts } from "@/lib/seo";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { indexable, siteUrl } = seoTexts(await getSiteSettings());
  return {
    // Painel e links de orçamento (privados) nunca aparecem nos buscadores.
    rules: indexable ? { userAgent: "*", allow: "/", disallow: ["/painel", "/orcamento"] } : { userAgent: "*", disallow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
