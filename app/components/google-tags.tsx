import Script from "next/script";
import { getSiteSettings } from "@/lib/seo";

/* Google Analytics 4 e Google Tag Manager, quando configurados.
   Os eventos (produto visto, carrinho, busca, WhatsApp) saem do mesmo rastreador das Análises (lib/tracker.ts),
   então nada é contado em dobro. O painel e quem administra a loja ficam de fora. */
export async function GoogleTags() {
  const settings = await getSiteSettings();
  const ga4 = /^G-[A-Z0-9]+$/.test(settings?.ga4Id ?? "") ? settings!.ga4Id : "";
  const gtm = /^GTM-[A-Z0-9]+$/.test(settings?.gtmId ?? "") ? settings!.gtmId : "";
  if (!ga4 && !gtm) return null;

  // Não carrega no painel nem no navegador de quem administra (mesma regra das Análises).
  const skip = `location.pathname.startsWith('/painel')||localStorage.getItem('defsilk:no-track')==='1'`;
  return (
    <>
      <Script id="google-base" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};window.__defsilkTags=!(${skip});`}
      </Script>
      {ga4 ? (
        <Script id="ga4" strategy="afterInteractive">
          {`if(window.__defsilkTags){var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=${ga4}';document.head.appendChild(s);gtag('js',new Date());gtag('config','${ga4}');}`}
        </Script>
      ) : null}
      {gtm ? (
        <Script id="gtm" strategy="afterInteractive">
          {`if(window.__defsilkTags){dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id=${gtm}';document.head.appendChild(s);}`}
        </Script>
      ) : null}
    </>
  );
}
