import type { OpeningHours, Product, Settings } from "@/types/api";
import { productPath } from "./slug";

/* Dados estruturados (Schema.org em JSON-LD) gerados SÓ a partir do que está cadastrado.
   Usado nas páginas públicas e na prévia do painel — a prévia mostra exatamente o que o Google recebe. */

type Json = Record<string, unknown>;

const DAY: Record<string, string> = {
  Mo: "Monday",
  Tu: "Tuesday",
  We: "Wednesday",
  Th: "Thursday",
  Fr: "Friday",
  Sa: "Saturday",
  Su: "Sunday",
};

const clean = <T extends Json>(object: T): T =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== "" && value !== undefined && value !== null && !(Array.isArray(value) && !value.length))) as T;

/** Título efetivo do produto (o que vai para o Google). */
export function productTitle(product: Pick<Product, "name" | "seoTitle">, storeName: string) {
  return product.seoTitle?.trim() || `${product.name} | ${storeName}`;
}

/** Descrição efetiva: a de SEO ou o começo da descrição normal. */
export function productDescription(product: Pick<Product, "description" | "seoDescription" | "name">) {
  const text = (product.seoDescription?.trim() || product.description.trim()).replace(/\s+/g, " ");
  return text.length > 160 ? `${text.slice(0, 157).trimEnd()}…` : text;
}

export function productJsonLd(product: Product, settings: Settings, siteUrl: string): Json {
  const url = `${siteUrl}${productPath(product)}`;
  const brand = product.brand || settings.merchantBrandDefault || settings.businessName || settings.storeName;
  const gtinKey = product.gtin ? `gtin${product.gtin.length}` : "";
  return clean({
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: (product.seoDescription || product.description).trim(),
    url,
    sku: product.id,
    image: product.images.map(image => image.url),
    category: product.category?.name,
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    ...(gtinKey ? { [gtinKey]: product.gtin } : {}),
    mpn: product.mpn,
    keywords: [product.focusKeyword, product.relatedTerms].filter(Boolean).join(", "),
    // Cada lote é uma oferta: o preço vale para a quantidade inteira (não por unidade).
    offers: product.tiers.map(tier =>
      clean({
        "@type": "Offer",
        url,
        priceCurrency: "BRL",
        price: tier.price.toFixed(2),
        availability: "https://schema.org/MadeToOrder",
        itemCondition: "https://schema.org/NewCondition",
        eligibleQuantity: { "@type": "QuantitativeValue", value: tier.quantity, unitCode: "C62" },
        seller: { "@type": "Organization", name: settings.businessName || settings.storeName },
      }),
    ),
  });
}

function openingHours(hours: OpeningHours[]) {
  return hours.map(row => ({ "@type": "OpeningHoursSpecification", dayOfWeek: row.days.map(day => DAY[day]), opens: row.opens, closes: row.closes }));
}

/** Dados do site e da empresa (página inicial). LocalBusiness só quando ligado e com endereço. */
export function siteJsonLd(settings: Settings, siteUrl: string): Json[] {
  const name = settings.businessName || settings.storeName;
  const hasAddress = Boolean(settings.addressCity && settings.addressStreet);
  const local = settings.localBusinessEnabled && hasAddress;
  const phone = settings.phone || (settings.whatsapp ? `+${settings.whatsapp}` : "");
  const sameAs = [settings.instagram, settings.googleBusinessUrl].filter(Boolean);
  const business = clean({
    "@context": "https://schema.org",
    "@type": local ? "LocalBusiness" : "Organization",
    "@id": `${siteUrl}/#empresa`,
    name,
    legalName: settings.legalName,
    url: siteUrl,
    logo: settings.logoUrl,
    image: settings.logoUrl || settings.seoImageUrl,
    description: settings.seoDescription,
    telephone: phone,
    sameAs,
    areaServed: settings.serviceArea,
    address: hasAddress
      ? clean({
          "@type": "PostalAddress",
          streetAddress: [settings.addressStreet, settings.addressNumber].filter(Boolean).join(", "),
          addressLocality: settings.addressCity,
          addressRegion: settings.addressState,
          postalCode: settings.addressPostalCode,
          addressCountry: settings.addressCountry || "BR",
        })
      : undefined,
    openingHoursSpecification: local ? openingHours(settings.openingHours ?? []) : undefined,
  });
  const website = clean({
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#site`,
    name,
    url: siteUrl,
    inLanguage: settings.language || "pt-BR",
    publisher: { "@id": `${siteUrl}/#empresa` },
  });
  return [website, business];
}

/** Serializa para <script type="application/ld+json"> sem permitir fechar a tag. */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
