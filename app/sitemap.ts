import type { MetadataRoute } from "next";
import { getPublicProducts, getSiteSettings, seoTexts } from "@/lib/seo";
import { productPath } from "@/lib/slug";

/** Página inicial + cada produto visível e liberado para o Google. Atualiza sozinho (cache de 5 min). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, settings] = await Promise.all([getPublicProducts(), getSiteSettings()]);
  const { siteUrl, indexable } = seoTexts(settings);
  if (!indexable) return [];
  return [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    ...products
      .filter(product => product.seoIndexable !== false)
      .map(product => ({
        url: `${siteUrl}${productPath(product)}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
        images: product.images.slice(0, 1).map(image => image.url),
      })),
  ];
}
