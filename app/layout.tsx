import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { getSiteSettings, seoTexts } from "@/lib/seo";
import { GoogleTags } from "./components/google-tags";
import { Toaster } from "./components/toaster";
import { AppProviders } from "./providers/app-providers";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

/** Título, descrição e prévias de compartilhamento vêm de Marketing → SEO / Compartilhamento. */
export async function generateMetadata(): Promise<Metadata> {
  const seo = seoTexts(await getSiteSettings());
  return {
    metadataBase: new URL(seo.siteUrl),
    title: { default: seo.title, template: `%s | ${seo.store}` },
    description: seo.description,
    keywords: seo.keywords.length ? seo.keywords : undefined,
    applicationName: seo.store,
    icons: { icon: seo.favicon ?? "/icon-192.png", apple: "/apple-icon.png" },
    alternates: { canonical: "/" },
    robots: seo.indexable ? { index: true, follow: true } : { index: false, follow: false },
    verification: {
      google: seo.verification,
      other: seo.bing ? { "msvalidate.01": seo.bing } : undefined,
    },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: seo.store,
      title: seo.ogTitle || seo.title,
      description: seo.ogDescription || seo.description,
      images: seo.image ? [{ url: seo.image, width: 1200, height: 630 }] : undefined,
    },
    twitter: {
      card: seo.image ? "summary_large_image" : "summary",
      title: seo.ogTitle || seo.title,
      description: seo.ogDescription || seo.description,
      images: seo.image ? [seo.image] : undefined,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d0f0e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={jakarta.variable}>
      <body>
        {/* GA4 / Tag Manager só quando configurados em Marketing → SEO */}
        <Suspense fallback={null}>
          <GoogleTags />
        </Suspense>
        <AppProviders>
          {children}
          <Toaster />
        </AppProviders>
      </body>
    </html>
  );
}
