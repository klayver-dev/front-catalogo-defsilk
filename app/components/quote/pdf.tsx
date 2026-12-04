"use client";

/* Gera o PDF no navegador (painel e página pública), sob demanda: a biblioteca só é baixada no primeiro uso. */
import { pdfFileName } from "@/lib/quote";
import type { PdfQuoteData } from "./quote-pdf";

/** Converte uma imagem (qualquer formato que o navegador abra) em data URL PNG/JPEG reduzido, que o PDF aceita. */
function imageToDataUrl(url: string, maxSize: number, type: "image/png" | "image/jpeg"): Promise<string | null> {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 8000);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);
        if (type === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(type, 0.86));
      } catch {
        resolve(null); // imagem sem CORS: o PDF sai sem a foto, mas sai
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export async function buildQuotePdf(quote: PdfQuoteData, storeName: string): Promise<Blob> {
  const [{ pdf }, { QuotePdf }] = await Promise.all([import("@react-pdf/renderer"), import("./quote-pdf")]);
  const [logo, ...images] = await Promise.all([
    imageToDataUrl("/logo.png", 480, "image/png"),
    ...quote.items.map(item => (item.imageUrl ? imageToDataUrl(item.imageUrl, 200, "image/jpeg") : Promise.resolve(null))),
  ]);
  return pdf(<QuotePdf quote={quote} storeName={storeName || "Déf Silk"} logo={logo} images={images} />).toBlob();
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Abre o PDF numa aba. A aba é aberta antes de gerar para o navegador não bloquear como pop-up. */
export async function previewPdf(generate: () => Promise<Blob>) {
  const tab = window.open("", "_blank");
  try {
    const blob = await generate();
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

export function canShareFiles() {
  if (typeof navigator === "undefined" || !navigator.canShare) return false;
  try {
    return navigator.canShare({ files: [new File([""], "teste.pdf", { type: "application/pdf" })] });
  } catch {
    return false;
  }
}

/** Compartilhamento nativo do arquivo (celular). Devolve false se o usuário cancelou. */
export async function shareFile(blob: Blob, fileName: string, text: string) {
  const file = new File([blob], fileName, { type: "application/pdf" });
  try {
    await navigator.share({ files: [file], title: fileName, text });
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return false;
    throw error;
  }
}

export { pdfFileName };
