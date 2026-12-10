import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductView } from "@/app/components/catalog/product-view";
import { getPublicProduct, getSiteSettings, seoTexts } from "@/lib/seo";
import { productPath } from "@/lib/slug";
import { jsonLdString, productDescription, productJsonLd } from "@/lib/structured-data";

/** Cada produto com título, descrição, foto e endereço próprios no Google e no card do WhatsApp.
 *  Campos de SEO do produto têm prioridade; em branco, usa nome e descrição. */
export async function generateMetadata({ params }: PageProps<"/produto/[id]">): Promise<Metadata> {
  const { id } = await params;
  const [product, settings] = await Promise.all([getPublicProduct(id), getSiteSettings()]);
  if (!product) return { title: "Produto não encontrado", robots: { index: false, follow: true } };

  const seo = seoTexts(settings);
  const from = product.tiers.length ? Math.min(...product.tiers.map(tier => tier.price)) : 0;
  const price = from && !product.seoDescription ? ` A partir de ${from.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` : "";
  const description = (productDescription(product) || `${product.name} personalizado com a sua marca.`) + price;
  const title = product.seoTitle || product.name;
  const image = product.images[0];
  const keywords = [product.focusKeyword, ...product.relatedTerms.split(",")].map(word => word.trim()).filter(Boolean);
  const indexable = seo.indexable && product.seoIndexable;

  return {
    // seoTitle já vem completo; o nome do produto recebe "| Loja" pelo template do layout.
    title: product.seoTitle ? { absolute: product.seoTitle } : product.name,
    description,
    keywords: keywords.length ? keywords : undefined,
    alternates: { canonical: productPath(product) },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type: "website",
      url: productPath(product),
      title,
      description,
      images: image ? [{ url: image.url, alt: image.alt || product.name }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image.url] : undefined },
  };
}

/** Dados estruturados (Schema.org Product) gerados dos dados reais do produto. */
async function ProductStructuredData({ params }: { params: PageProps<"/produto/[id]">["params"] }) {
  const { id } = await params;
  const [product, settings] = await Promise.all([getPublicProduct(id), getSiteSettings()]);
  if (!product || !settings) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(productJsonLd(product, settings, seoTexts(settings).siteUrl)) }} />;
}

export default function ProductPage({ params }: PageProps<"/produto/[id]">) {
  return (
    <>
      <Suspense fallback={null}>
        <ProductStructuredData params={params} />
      </Suspense>
      <Suspense>
        <ProductView />
      </Suspense>
    </>
  );
}
