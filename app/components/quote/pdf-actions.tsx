"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { IconDownload, IconEye, IconShare } from "../icons";
import { buildQuotePdf, canShareFiles, downloadBlob, pdfFileName, previewPdf, shareFile } from "./pdf";
import type { PdfQuoteData } from "./quote-pdf";

type Props = {
  quote: PdfQuoteData;
  storeName: string;
  /** Texto que acompanha o arquivo no compartilhamento nativo. */
  shareText: string;
  className?: string;
};

type Action = "preview" | "download" | "share";

/** Visualizar, baixar e compartilhar o PDF. Cada clique gera o arquivo de novo a partir da versão. */
export function PdfActions({ quote, storeName, shareText, className = "" }: Props) {
  const [busy, setBusy] = useState<Action | null>(null);
  // Só é montado no navegador, depois de carregar o orçamento: pode consultar o navigator direto.
  const [shareable] = useState(canShareFiles);

  const fileName = pdfFileName(quote.number, quote.version);
  const generate = () => buildQuotePdf(quote, storeName);

  async function run(action: Action) {
    setBusy(action);
    try {
      if (action === "preview") await previewPdf(generate);
      else if (action === "download") {
        downloadBlob(await generate(), fileName);
        toast.success(`PDF ${fileName} gerado`);
      } else await shareFile(await generate(), fileName, shareText);
    } catch {
      toast.error("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => run("preview")} disabled={Boolean(busy)}>
        <IconEye />
        {busy === "preview" ? "Gerando..." : "Ver PDF"}
      </button>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => run("download")} disabled={Boolean(busy)}>
        <IconDownload />
        {busy === "download" ? "Gerando..." : "Baixar PDF"}
      </button>
      {shareable ? (
        <button type="button" className="btn btn-outline btn-sm" onClick={() => run("share")} disabled={Boolean(busy)}>
          <IconShare />
          {busy === "share" ? "Gerando..." : "Enviar PDF"}
        </button>
      ) : null}
    </div>
  );
}
