"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import { useSettings } from "@/hooks/use-catalog";
import { useCreateQuoteVersion, useDeleteQuote, useDiscardQuoteDraft, useDuplicateQuote, useQuote } from "@/hooks/use-quotes";
import { errorMessage } from "@/lib/api";
import { centsToBrl, formatDate, formatDateTime, formatQuoteNumber, publicQuoteUrl, whatsappShareUrl } from "@/lib/quote";
import type { QuoteDetail, QuoteEventType, QuoteVersion } from "@/types/api";
import { IconArrowUpRight, IconBack, IconCopy, IconEdit, IconLink, IconPlus, IconTrash, IconWhatsapp } from "../../icons";
import { PdfActions } from "../../quote/pdf-actions";
import { QuoteDocument } from "../../quote/quote-document";
import { ConfirmDialog } from "../dialog";
import { canDeleteQuote } from "./quotes-list";
import { RowMenu, StatusBadge, copyQuoteLink } from "./quote-ui";

const EVENT: Record<QuoteEventType, { label: string; dot: string }> = {
  CREATED: { label: "Criado", dot: "bg-[#8a8a8a]" },
  UPDATED: { label: "Atualizado", dot: "bg-[#8a8a8a]" },
  ITEM_ADDED: { label: "Produto adicionado", dot: "bg-[#8a8a8a]" },
  ITEM_REMOVED: { label: "Produto removido", dot: "bg-[#8a8a8a]" },
  PUBLISHED: { label: "Publicado", dot: "bg-[#069ed4]" },
  VIEWED: { label: "Link acessado", dot: "bg-[#a78bfa]" },
  ACCEPTED: { label: "Aceito", dot: "bg-[#5fa37b]" },
  REJECTED: { label: "Recusado", dot: "bg-[#d64545]" },
  EXPIRED: { label: "Expirado", dot: "bg-[#f59e0b]" },
  VERSION_CREATED: { label: "Nova versão criada", dot: "bg-[#8a8a8a]" },
  VERSION_PUBLISHED: { label: "Nova versão publicada", dot: "bg-[#069ed4]" },
  VERSION_DISCARDED: { label: "Rascunho descartado", dot: "bg-[#8a8a8a]" },
  DUPLICATED: { label: "Duplicado", dot: "bg-[#8a8a8a]" },
};

const VERSION_STATUS: Record<QuoteVersion["status"], string> = {
  DRAFT: "Rascunho",
  PUBLISHED: "Ativa",
  SUPERSEDED: "Substituída",
};

type Pending = "discard" | "delete" | null;

function ShareCard({ quote, storeName }: { quote: QuoteDetail; storeName: string }) {
  const url = publicQuoteUrl(quote.publicToken!);
  const active = quote.versions.find(v => v.status === "PUBLISHED");
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Link do cliente</h2>
          <p>Abre sem login e mostra só este orçamento{active ? ` (versão ${active.version})` : ""}.</p>
        </div>
      </div>
      <div className="panel-body [display:grid] grid-cols-[minmax(0,1fr)] gap-3">
        <div className="flex gap-2 max-[520px]:flex-col">
          <input className="input font-mono text-[13px]!" readOnly value={url} onFocus={e => e.currentTarget.select()} aria-label="Link público" />
          <button type="button" className="btn btn-outline" onClick={() => void copyQuoteLink(quote.publicToken!)}>
            <IconLink />
            Copiar
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            className="btn btn-sm border-0 bg-[#25a35a] text-white hover:opacity-90"
            href={whatsappShareUrl(active?.client ?? quote.client, quote.number, url)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconWhatsapp />
            Enviar no WhatsApp
          </a>
          <a className="btn btn-outline btn-sm" href={`/orcamento/${quote.publicToken}?painel=1`} target="_blank" rel="noopener">
            <IconArrowUpRight />
            Abrir página pública
          </a>
        </div>
        {active ? (
          <PdfActions
            quote={{ ...active, number: quote.number }}
            storeName={storeName}
            shareText={`Orçamento nº ${formatQuoteNumber(quote.number)} — ${active.client}`}
          />
        ) : null}
      </div>
    </section>
  );
}

function TrackingCard({ quote }: { quote: QuoteDetail }) {
  const rows: [string, string][] = [
    ["Publicado em", formatDateTime(quote.publishedAt)],
    ["Visualizações", String(quote.viewCount)],
    ["Primeira visualização", formatDateTime(quote.firstViewedAt)],
    ["Última visualização", formatDateTime(quote.lastViewedAt)],
  ];
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Acompanhamento</h2>
        <StatusBadge status={quote.status} />
      </div>
      <div className="panel-body [display:grid] grid-cols-[minmax(0,1fr)] gap-3 text-[14px]">
        <dl className="m-0 [display:grid] grid-cols-2 gap-3">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[12px] font-semibold text-(--muted)">{label}</dt>
              <dd className="m-0 mt-0.5 font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        {quote.status === "ACCEPTED" && quote.decidedAt ? (
          <p className="alert m-0">
            Aceito por <b>{quote.decisionName}</b> em {formatDateTime(quote.decidedAt)}.
          </p>
        ) : null}
        {quote.status === "REJECTED" && quote.decidedAt ? (
          <p className="alert alert-danger m-0">
            Recusado em {formatDateTime(quote.decidedAt)}.
            {quote.decisionReason ? (
              <>
                <br />
                Motivo: <span className="font-normal">“{quote.decisionReason}”</span>
              </>
            ) : null}
          </p>
        ) : null}
        {quote.status === "EXPIRED" ? <p className="alert alert-danger m-0">Validade vencida em {formatDate(quote.validUntil)}. Crie uma nova versão para renovar.</p> : null}
      </div>
    </section>
  );
}

export function QuoteDetails({ quoteId }: { quoteId: string }) {
  const router = useRouter();
  const quote = useQuote(quoteId);
  const settings = useSettings();
  const createVersion = useCreateQuoteVersion();
  const discard = useDiscardQuoteDraft();
  const duplicate = useDuplicateQuote();
  const remove = useDeleteQuote();
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  if (quote.isPending) {
    return (
      <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
        <div className="skeleton h-10 w-72" />
        <div className="skeleton h-40" />
        <div className="skeleton h-96" />
      </div>
    );
  }
  if (quote.isError) {
    return (
      <div className="empty">
        {errorMessage(quote.error, "Não foi possível carregar o orçamento.")}
        <br />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => router.push("/painel/orcamentos")}>
          Voltar aos orçamentos
        </button>
      </div>
    );
  }

  const data = quote.data;
  const storeName = settings.data?.storeName ?? "";
  const draft = data.versions.find(v => v.status === "DRAFT");
  const active = data.versions.find(v => v.status === "PUBLISHED");
  const shown = data.versions.find(v => v.version === selected) ?? active ?? draft ?? data.versions[0];
  const number = formatQuoteNumber(data.number);

  function onNewVersion() {
    createVersion.mutate(data.id, {
      onSuccess: () => {
        toast.success("Nova versão criada para edição");
        router.push(`/painel/orcamentos/${data.id}/editar`);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível criar a nova versão")),
    });
  }

  function onDuplicate() {
    duplicate.mutate(data.id, {
      onSuccess: copy => {
        toast.success(`Orçamento ${formatQuoteNumber(copy.number)} criado como cópia`);
        router.push(`/painel/orcamentos/${copy.id}/editar`);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível duplicar")),
    });
  }

  function onConfirm() {
    if (pending === "discard") {
      discard.mutate(data.id, {
        onSuccess: () => {
          toast.success("Rascunho descartado");
          setSelected(null);
          setPending(null);
        },
        onError: error => toast.error(errorMessage(error, "Não foi possível descartar")),
      });
    } else if (pending === "delete") {
      remove.mutate(data.id, {
        onSuccess: () => {
          toast.success(`Orçamento ${number} excluído`);
          router.replace("/painel/orcamentos");
        },
        onError: error => toast.error(errorMessage(error, "Não foi possível excluir")),
      });
    }
  }

  return (
    <>
      <div className="admin-top">
        <div className="min-w-0">
          <button type="button" className="btn btn-ghost btn-sm -ml-3 mb-1" onClick={() => router.push("/painel/orcamentos")}>
            <IconBack />
            Orçamentos
          </button>
          <h1 className="flex flex-wrap items-center gap-3">
            Orçamento {number}
            <StatusBadge status={data.status} />
          </h1>
          <p className="break-words">
            {data.client}
            {data.title ? ` · ${data.title}` : ""} · {centsToBrl(data.totalCents)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {draft ? (
            <button type="button" className="btn btn-accent" onClick={() => router.push(`/painel/orcamentos/${data.id}/editar`)}>
              <IconEdit />
              {active ? `Editar rascunho v${draft.version}` : "Editar rascunho"}
            </button>
          ) : (
            <button type="button" className="btn btn-accent" onClick={onNewVersion} disabled={createVersion.isPending}>
              <IconPlus />
              {createVersion.isPending ? "Criando..." : "Criar nova versão"}
            </button>
          )}
          <RowMenu
            items={[
              { label: duplicate.isPending ? "Duplicando..." : "Duplicar", icon: <IconCopy />, onClick: onDuplicate },
              { label: "Descartar rascunho", icon: <IconTrash />, danger: true, hidden: !(draft && active), onClick: () => setPending("discard") },
              { label: "Excluir orçamento", icon: <IconTrash />, danger: true, hidden: !canDeleteQuote(data), onClick: () => setPending("delete") },
            ]}
          />
        </div>
      </div>

      <div className="form-layout">
        <div className="[display:grid] grid-cols-[minmax(0,1fr)] min-w-0 gap-4">
          {!data.publicToken ? (
            <div className="alert flex flex-wrap items-center justify-between gap-3">
              <span>Rascunho ainda não publicado: o cliente não tem acesso. Revise e publique para gerar o link.</span>
              {draft ? (
                <PdfActions quote={{ ...draft, number: data.number }} storeName={storeName} shareText={`Orçamento nº ${number}`} />
              ) : null}
            </div>
          ) : null}

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Versões</h2>
                <p>Versões publicadas nunca são alteradas; cada mudança gera uma nova.</p>
              </div>
            </div>
            <ul className="m-0 list-none p-0">
              {data.versions.map(version => (
                <li key={version.id} className="flex flex-wrap items-center gap-3 border-b border-(--line) px-5 py-3 last:border-b-0 max-[720px]:px-3.5">
                  <button
                    type="button"
                    onClick={() => setSelected(version.version)}
                    aria-pressed={shown.id === version.id}
                    className={`flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-[10px] border bg-transparent px-3 py-2 text-left text-(--text) ${
                      shown.id === version.id ? "border-(--accent)" : "border-transparent hover:border-(--line)"
                    }`}
                  >
                    <strong className="text-[15px]">v{version.version}</strong>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        version.status === "PUBLISHED"
                          ? "bg-(--accent-soft) text-(--accent-text)"
                          : version.status === "DRAFT"
                            ? "bg-white/10 text-(--text-2)"
                            : "bg-white/5 text-(--muted)"
                      }`}
                    >
                      {VERSION_STATUS[version.status]}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[13px] text-(--muted)">
                      {version.publishedAt ? `publicada em ${formatDateTime(version.publishedAt)}` : `editado em ${formatDateTime(version.updatedAt)}`}
                    </span>
                    <strong className="text-[14px]">{centsToBrl(version.totalCents)}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="[display:grid] grid-cols-[minmax(0,1fr)] gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-[16px]">
                Versão {shown.version} · {VERSION_STATUS[shown.status].toLowerCase()}
              </h2>
              <PdfActions
                quote={{ ...shown, number: data.number }}
                storeName={storeName}
                shareText={`Orçamento nº ${number} — ${shown.client}`}
              />
            </div>
            <QuoteDocument content={shown} number={data.number} version={shown.version} />
          </section>
        </div>

        <aside className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
          {data.publicToken ? <ShareCard quote={data} storeName={storeName} /> : null}
          <TrackingCard quote={data} />
          <section className="panel">
            <div className="panel-head">
              <h2>Histórico</h2>
            </div>
            <ol className="panel-body m-0 [display:grid] grid-cols-[minmax(0,1fr)] list-none gap-0 max-h-[560px] overflow-y-auto">
              {data.events.map((event, index) => (
                <li key={event.id} className="relative [display:grid] grid-cols-[14px_1fr] gap-3 pb-4 last:pb-0">
                  {index < data.events.length - 1 ? <span className="absolute bottom-0 left-[6px] top-4 w-px bg-(--line)" aria-hidden="true" /> : null}
                  <span className={`mt-1.5 size-3 rounded-full ${EVENT[event.type].dot}`} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="m-0 text-[13.5px] font-bold">
                      {EVENT[event.type].label}
                      {event.version ? <span className="font-normal text-(--muted)"> · v{event.version}</span> : null}
                    </p>
                    <p className="m-0 text-[13px] text-(--text-2)">{event.description}</p>
                    <time className="text-[12px] text-(--muted)" dateTime={event.createdAt}>
                      {formatDateTime(event.createdAt)}
                    </time>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      {pending ? (
        <ConfirmDialog
          title={pending === "discard" ? "Descartar rascunho?" : "Excluir orçamento?"}
          message={
            pending === "discard" ? (
              <>
                O rascunho da versão <b>{draft?.version}</b> será apagado. O cliente continua vendo a versão {active?.version}.
              </>
            ) : (
              <>
                O orçamento <b>{number}</b> nunca foi publicado e será apagado definitivamente.
              </>
            )
          }
          confirmLabel={pending === "discard" ? "Descartar" : "Excluir"}
          pendingLabel={pending === "discard" ? "Descartando..." : "Excluindo..."}
          pending={discard.isPending || remove.isPending}
          onConfirm={onConfirm}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </>
  );
}
