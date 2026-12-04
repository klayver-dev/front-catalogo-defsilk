"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { quotePublicService } from "@/app/services/quote.service";
import { useSettings } from "@/hooks/use-catalog";
import { usePublicQuote, useQuoteDecision } from "@/hooks/use-quotes";
import { ApiError, errorMessage } from "@/lib/api";
import { waLink } from "@/lib/catalog";
import { centsToBrl, formatDate, formatDateTime, formatQuoteNumber } from "@/lib/quote";
import type { PublicQuote } from "@/types/api";
import { FormModal } from "../admin/dialog";
import { IconCheck, IconClose, IconWhatsapp } from "../icons";
import { PdfActions } from "./pdf-actions";
import { QuoteDocument } from "./quote-document";

const VISIT_KEY = "defsilk:quote-visit";

/** Id aleatório por aba (sessionStorage): sem cookies nem dados pessoais, só para não contar recarregamentos. */
function visitId() {
  try {
    const saved = sessionStorage.getItem(VISIT_KEY);
    if (saved) return saved;
    const id = crypto.randomUUID();
    sessionStorage.setItem(VISIT_KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function StatusBanner({ quote }: { quote: PublicQuote }) {
  const base = "flex flex-wrap items-center gap-x-2 gap-y-1 px-5 py-3 text-[14px] font-semibold sm:px-8";
  if (quote.status === "ACCEPTED" && quote.decision) {
    return (
      <div className={`${base} bg-[#e9f4ee] text-[#2f6b48]`}>
        <IconCheck className="size-5" />
        Orçamento aceito{quote.decision.name ? ` por ${quote.decision.name}` : ""} em {formatDateTime(quote.decision.at)}.
      </div>
    );
  }
  if (quote.status === "REJECTED" && quote.decision) {
    return (
      <div className={`${base} bg-[#fdeeee] text-[#a83232]`}>
        <IconClose className="size-5" />
        Orçamento recusado em {formatDateTime(quote.decision.at)}.
      </div>
    );
  }
  if (quote.status === "EXPIRED") {
    return (
      <div className={`${base} bg-[#fff6e5] text-[#8a5a00]`}>
        Este orçamento venceu em {formatDate(quote.validUntil)} e não pode mais ser aceito. Fale com a loja para receber uma versão atualizada.
      </div>
    );
  }
  return (
    <div className={`${base} bg-[#e2f4fb] text-[#04729a]`}>
      Válido até {formatDate(quote.validUntil)}. Revise os itens e responda pelo botão no fim da página.
    </div>
  );
}

function NotFound() {
  return (
    <main className="[display:grid] grid-cols-[minmax(0,1fr)] min-h-dvh place-items-center bg-[#f1f3f2] px-5 text-center">
      <div className="[display:grid] max-w-md justify-items-center gap-3">
        <div className="rounded-[16px] bg-black px-6 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
          <img src="/logo.png" alt="Déf Silk" className="h-12 w-auto" />
        </div>
        <h1 className="m-0 text-[22px]">Orçamento não encontrado</h1>
        <p className="m-0 text-[#6b726e]">O link pode estar incompleto ou o orçamento não está mais disponível. Confira o link recebido ou fale com a loja.</p>
      </div>
    </main>
  );
}

export function PublicQuoteView() {
  const { token } = useParams<{ token: string }>();
  const params = useSearchParams();
  // Aberto pelo painel: não conta como visualização do cliente nem permite responder.
  const fromPanel = params.get("painel") === "1";
  const quote = usePublicQuote(token);
  const settings = useSettings();
  const decision = useQuoteDecision(token);
  const [dialog, setDialog] = useState<"accept" | "reject" | null>(null);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [nameError, setNameError] = useState("");
  const counted = useRef(false);

  const loaded = Boolean(quote.data);
  useEffect(() => {
    if (!loaded || fromPanel || counted.current) return;
    counted.current = true;
    quotePublicService.registerView(token, visitId()).catch(() => undefined); // contagem não pode atrapalhar a leitura
  }, [loaded, fromPanel, token]);

  if (quote.isPending) {
    return (
      <main className="min-h-dvh bg-[#f1f3f2] px-3 py-6 sm:py-10">
        <div className="mx-auto [display:grid] grid-cols-[minmax(0,1fr)] max-w-[900px] gap-4">
          <div className="skeleton h-24" />
          <div className="skeleton h-[480px]" />
        </div>
      </main>
    );
  }
  if (quote.isError) {
    if (quote.error instanceof ApiError && quote.error.status === 404) return <NotFound />;
    return (
      <main className="[display:grid] grid-cols-[minmax(0,1fr)] min-h-dvh place-items-center bg-[#f1f3f2] px-5 text-center">
        <div className="[display:grid] justify-items-center gap-3">
          <p className="m-0 text-[#6b726e]">{errorMessage(quote.error, "Não foi possível carregar o orçamento.")}</p>
          <button type="button" className="btn btn-black" onClick={() => void quote.refetch()}>
            Tentar novamente
          </button>
        </div>
      </main>
    );
  }

  const data = quote.data;
  const number = formatQuoteNumber(data.number);
  const open = data.status === "OPEN";
  const storeName = settings.data?.storeName ?? "";
  const whatsapp = settings.data?.whatsapp;

  function closeDialog() {
    if (decision.isPending) return;
    setDialog(null);
    setNameError("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (dialog === "accept" && name.trim().length < 2) {
      setNameError("Informe o nome de quem está aprovando.");
      return;
    }
    decision.mutate(dialog === "accept" ? { accept: true, name: name.trim() } : { accept: false, reason: reason.trim() }, {
      onSuccess: result => {
        setDialog(null);
        toast.success(result.status === "ACCEPTED" ? "Orçamento aceito! Obrigado pela confirmação." : "Resposta registrada. Obrigado!");
        window.scrollTo({ top: 0, behavior: "smooth" });
      },
      onError: error => {
        toast.error(errorMessage(error, "Não foi possível registrar a resposta"));
        // Já respondido ou vencido em outra aba: mostra o estado atual.
        if (error instanceof ApiError && error.status === 409) {
          setDialog(null);
          void quote.refetch();
        }
      },
    });
  }

  return (
    <main className={`min-h-dvh bg-[#f1f3f2] px-3 py-6 sm:py-10 ${open && !fromPanel ? "pb-32" : ""}`}>
      <div className="mx-auto [display:grid] grid-cols-[minmax(0,1fr)] max-w-[900px] gap-4">
        {fromPanel ? (
          <p className="m-0 rounded-[12px] bg-black px-4 py-3 text-[13px] font-semibold text-white">
            Visualização do painel: esta abertura não conta como acesso do cliente e as respostas ficam desativadas.
          </p>
        ) : null}

        <QuoteDocument content={data} number={data.number} version={data.version > 1 ? data.version : null} banner={<StatusBanner quote={data} />} />

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-[#e4e8e6] bg-white p-4 sm:p-5">
          <div>
            <strong className="block text-[15px]">Arquivo do orçamento</strong>
            <small className="text-[#6b726e]">PDF com todos os itens e condições, para guardar ou encaminhar.</small>
          </div>
          <PdfActions quote={data} storeName={storeName} shareText={`Orçamento nº ${number}${storeName ? ` — ${storeName}` : ""}`} />
          {whatsapp ? (
            <a
              className="btn btn-sm w-full border-0 bg-[#25a35a] text-white hover:opacity-90 sm:w-auto"
              href={waLink(whatsapp, `Olá! Tenho uma dúvida sobre o orçamento nº ${number}.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <IconWhatsapp />
              Falar com a loja
            </a>
          ) : null}
        </section>
      </div>

      {open && !fromPanel ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4e8e6] bg-white/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-[0_-6px_20px_rgba(0,0,0,.08)] backdrop-blur">
          <div className="mx-auto flex max-w-[900px] flex-wrap items-center justify-between gap-3">
            <div>
              <small className="block text-[12px] text-[#6b726e]">Total do orçamento nº {number}</small>
              <strong className="text-[20px]">{centsToBrl(data.totalCents)}</strong>
            </div>
            <div className="flex flex-1 justify-end gap-2 sm:flex-none">
              <button type="button" className="btn btn-outline flex-1 sm:flex-none" onClick={() => setDialog("reject")}>
                Recusar
              </button>
              <button type="button" className="btn btn-accent flex-1 sm:flex-none" onClick={() => setDialog("accept")}>
                <IconCheck />
                Aceitar orçamento
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {dialog === "accept" ? (
        <FormModal
          title="Aceitar orçamento"
          subtitle={`Nº ${number} · total ${centsToBrl(data.totalCents)}`}
          submitLabel="Confirmar aceite"
          pending={decision.isPending}
          onClose={closeDialog}
          onSubmit={submit}
        >
          <p className="m-0 text-[14px] text-[#3b413e]">
            Ao confirmar, você aprova os produtos, valores e condições deste orçamento. A data e a hora do aceite ficam registradas.
          </p>
          <label className="field">
            <span>Nome de quem está aprovando *</span>
            <input
              className="input"
              autoFocus
              maxLength={120}
              autoComplete="name"
              value={name}
              onChange={e => {
                setName(e.target.value);
                setNameError("");
              }}
            />
            {nameError ? <em className="field-error">{nameError}</em> : null}
          </label>
        </FormModal>
      ) : null}
      {dialog === "reject" ? (
        <FormModal
          title="Recusar orçamento"
          subtitle={`Nº ${number}`}
          submitLabel="Confirmar recusa"
          pending={decision.isPending}
          onClose={closeDialog}
          onSubmit={submit}
        >
          <p className="m-0 text-[14px] text-[#3b413e]">Se quiser, conte o motivo: ajuda a loja a preparar uma proposta melhor.</p>
          <label className="field">
            <span>Motivo (opcional)</span>
            <textarea className="input h-auto! min-h-24 py-2.5!" maxLength={1000} rows={4} value={reason} onChange={e => setReason(e.target.value)} />
          </label>
        </FormModal>
      ) : null}
    </main>
  );
}
