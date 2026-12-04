"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "react-toastify";
import { quoteAdminService } from "@/app/services/quote.service";
import { useSettings } from "@/hooks/use-catalog";
import { quoteKeys, useDeleteQuote, useDuplicateQuote, useQuotes } from "@/hooks/use-quotes";
import { errorMessage } from "@/lib/api";
import { STATUS, STATUS_ORDER, centsToBrl, formatDate, formatDateTime, formatQuoteNumber, todayIso } from "@/lib/quote";
import type { QuoteStatus, QuoteSummary } from "@/types/api";
import { IconArrowUpRight, IconCopy, IconDownload, IconEdit, IconLink, IconPlus, IconSearch, IconTrash } from "../../icons";
import { buildQuotePdf, downloadBlob, pdfFileName } from "../../quote/pdf";
import { ConfirmDialog } from "../dialog";
import { Pagination } from "../pagination";
import { SortableTh, SortSelect, sortList, useSort } from "../sortable";
import { RowMenu, StatusBadge, copyQuoteLink } from "./quote-ui";

const PAGE_SIZE = 10;
type SortKey = "createdAt" | "number" | "client" | "total" | "validUntil" | "status" | "lastViewedAt";

/** Nunca publicado = pode excluir (os publicados ficam para preservar o histórico). */
export const canDeleteQuote = (quote: Pick<QuoteSummary, "publicToken" | "activeVersion">) =>
  !quote.publicToken && quote.activeVersion === null;

export function QuotesList() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const quotes = useQuotes();
  const settings = useSettings();
  const duplicate = useDuplicateQuote();
  const remove = useDeleteQuote();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | QuoteStatus>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<QuoteSummary | null>(null);
  const [pdfBusy, setPdfBusy] = useState<string | null>(null);
  const { sort, setSort, toggle } = useSort<SortKey>({ key: "createdAt", dir: "desc" });

  const all = quotes.data ?? [];
  const count = (s: QuoteStatus) => all.filter(quote => quote.status === s).length;
  const term = q.trim().toLowerCase().replace(/^#|^n[º°o]\s*/, "");
  const createdDay = (quote: QuoteSummary) => todayIso(new Date(quote.createdAt));

  const list = sortList(
    all.filter(quote => {
      if (status && quote.status !== status) return false;
      if (from && createdDay(quote) < from) return false;
      if (to && createdDay(quote) > to) return false;
      if (!term) return true;
      const number = formatQuoteNumber(quote.number);
      return number.includes(term) || String(quote.number) === term || `${quote.client} ${quote.title}`.toLowerCase().includes(term);
    }),
    sort,
    {
      createdAt: quote => quote.createdAt,
      number: quote => quote.number,
      client: quote => quote.client,
      total: quote => quote.totalCents,
      validUntil: quote => quote.validUntil,
      status: quote => STATUS_ORDER.indexOf(quote.status),
      lastViewedAt: quote => quote.lastViewedAt ?? "",
    },
  );
  const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const filtered = Boolean(q || status || from || to);

  const resetPage = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  function onDuplicate(quote: QuoteSummary) {
    duplicate.mutate(quote.id, {
      onSuccess: copy => {
        toast.success(`Orçamento ${formatQuoteNumber(copy.number)} criado como cópia`);
        router.push(`/painel/orcamentos/${copy.id}/editar`);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível duplicar")),
    });
  }

  async function onPdf(quote: QuoteSummary) {
    setPdfBusy(quote.id);
    try {
      const detail = await queryClient.fetchQuery({ queryKey: quoteKeys.detail(quote.id), queryFn: () => quoteAdminService.get(quote.id) });
      // Publicado: a versão que o cliente vê. Antes de publicar: o rascunho.
      const version = detail.versions.find(v => v.status === "PUBLISHED") ?? detail.versions[0];
      const blob = await buildQuotePdf({ ...version, number: detail.number }, settings.data?.storeName ?? "");
      downloadBlob(blob, pdfFileName(detail.number, version.version));
      toast.success("PDF gerado");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível gerar o PDF"));
    } finally {
      setPdfBusy(null);
    }
  }

  function confirmDelete() {
    if (!deleting) return;
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(`Orçamento ${formatQuoteNumber(deleting.number)} excluído`);
        setDeleting(null);
      },
      onError: error => toast.error(errorMessage(error, "Não foi possível excluir")),
    });
  }

  const stats: { label: string; value: number; status: "" | QuoteStatus }[] = [
    { label: "Total", value: all.length, status: "" },
    ...STATUS_ORDER.map(s => ({ label: `${STATUS[s].label}s`, value: count(s), status: s })),
  ];

  return (
    <>
      <div className="admin-top">
        <div>
          <h1>Orçamentos</h1>
          <p>Monte propostas com produtos do catálogo e envie um link para o cliente.</p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => router.push("/painel/orcamentos/novo")}>
          <IconPlus />
          Novo orçamento
        </button>
      </div>

      <div className="stats grid-cols-2! sm:grid-cols-4! xl:grid-cols-7!">
        {stats.map(stat => (
          <button
            key={stat.label}
            type="button"
            onClick={() => resetPage(setStatus)(stat.status)}
            aria-pressed={status === stat.status}
            className={`stat cursor-pointer text-left transition-colors hover:border-(--strong-line)! ${
              stat.status && status === stat.status ? "border-(--accent)!" : ""
            }`}
          >
            <small>{stat.label}</small>
            <strong>{quotes.data ? stat.value : "–"}</strong>
          </button>
        ))}
      </div>

      <div className="panel">
        <div className="panel-head">
          <div className="filters">
            <label className="search">
              <IconSearch />
              <input
                type="search"
                placeholder="Buscar por número ou cliente..."
                value={q}
                onChange={e => resetPage(setQ)(e.target.value)}
              />
            </label>
            <select value={status} onChange={e => resetPage(setStatus)(e.target.value as "" | QuoteStatus)} aria-label="Filtrar por status">
              <option value="">Todos os status</option>
              {STATUS_ORDER.map(s => (
                <option key={s} value={s}>
                  {STATUS[s].label}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-(--muted) max-[720px]:w-full">
              <span>Criados de</span>
              <input
                type="date"
                className="input w-[150px]! max-[720px]:flex-1"
                value={from}
                max={to || undefined}
                onChange={e => resetPage(setFrom)(e.target.value)}
                aria-label="Criados a partir de"
              />
              <span>até</span>
              <input
                type="date"
                className="input w-[150px]! max-[720px]:flex-1"
                value={to}
                min={from || undefined}
                onChange={e => resetPage(setTo)(e.target.value)}
                aria-label="Criados até"
              />
            </div>
            <SortSelect
              sort={sort}
              onChange={setSort}
              options={[
                { key: "createdAt", label: "Data de criação" },
                { key: "number", label: "Número" },
                { key: "client", label: "Cliente" },
                { key: "total", label: "Total" },
                { key: "validUntil", label: "Validade" },
                { key: "status", label: "Status" },
                { key: "lastViewedAt", label: "Última visualização" },
              ]}
            />
            {filtered ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setQ("");
                  setStatus("");
                  setFrom("");
                  setTo("");
                  setPage(1);
                }}
              >
                Limpar filtros
              </button>
            ) : null}
            {quotes.data ? (
              <span className="result-count">
                {list.length} {list.length === 1 ? "orçamento" : "orçamentos"}
              </span>
            ) : null}
          </div>
        </div>

        <table className="table">
          <thead>
            <tr>
              <SortableTh label="Nº" sortKey="number" sort={sort} onSort={toggle} />
              <SortableTh label="Cliente" sortKey="client" sort={sort} onSort={toggle} />
              <SortableTh label="Criado em" sortKey="createdAt" sort={sort} onSort={toggle} />
              <SortableTh label="Total" sortKey="total" sort={sort} onSort={toggle} />
              <SortableTh label="Validade" sortKey="validUntil" sort={sort} onSort={toggle} />
              <SortableTh label="Status" sortKey="status" sort={sort} onSort={toggle} />
              <SortableTh label="Última visualização" sortKey="lastViewedAt" sort={sort} onSort={toggle} />
              <th />
            </tr>
          </thead>
          <tbody>
            {quotes.isPending ? (
              Array.from({ length: 4 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td className="td-prod" colSpan={8}>
                    <div className="skeleton" style={{ height: 18, width: `${60 - i * 8}%` }} />
                  </td>
                </tr>
              ))
            ) : quotes.isError ? (
              <tr>
                <td colSpan={8}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {errorMessage(quotes.error, "Não foi possível carregar os orçamentos.")}
                    <br />
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => void quotes.refetch()}>
                      Tentar novamente
                    </button>
                  </div>
                </td>
              </tr>
            ) : list.length ? (
              pageItems.map(quote => {
                const open = () => router.push(`/painel/orcamentos/${quote.id}`);
                return (
                  <tr key={quote.id}>
                    <td className="max-[720px]:hidden!">
                      <button type="button" className="cursor-pointer border-0 bg-transparent p-0 font-extrabold text-(--text) hover:underline" onClick={open}>
                        {formatQuoteNumber(quote.number)}
                      </button>
                      {quote.draftVersion && quote.activeVersion ? (
                        <small className="block text-[11px] text-(--muted)">v{quote.draftVersion} em edição</small>
                      ) : null}
                    </td>
                    <td className="td-prod">
                      <button type="button" className="block w-full cursor-pointer border-0 bg-transparent p-0 text-left text-(--text)" onClick={open}>
                        <strong className="block">
                          <span className="min-[721px]:hidden">{formatQuoteNumber(quote.number)} · </span>
                          {quote.client}
                        </strong>
                        <small className="block text-[12px] text-(--muted)">
                          {quote.title || "Sem título"}
                          <span className="min-[721px]:hidden">
                            {" "}
                            · {centsToBrl(quote.totalCents)} · válido até {formatDate(quote.validUntil)}
                          </span>
                        </small>
                      </button>
                    </td>
                    <td className="td-muted max-[720px]:hidden!">{formatDate(quote.createdAt)}</td>
                    <td className="max-[720px]:hidden!">
                      <strong>{centsToBrl(quote.totalCents)}</strong>
                    </td>
                    <td className="td-muted max-[720px]:hidden!">{formatDate(quote.validUntil)}</td>
                    <td>
                      <StatusBadge status={quote.status} />
                    </td>
                    <td className="td-muted max-[720px]:hidden!">
                      {quote.lastViewedAt ? (
                        <>
                          {formatDateTime(quote.lastViewedAt)}
                          <small className="block text-[11px]">
                            {quote.viewCount} {quote.viewCount === 1 ? "visualização" : "visualizações"}
                          </small>
                        </>
                      ) : quote.publicToken ? (
                        "Ainda não aberto"
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="td-actions max-[720px]:col-span-2 max-[720px]:w-full!">
                      <div className="row-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={open}>
                          Detalhes
                        </button>
                        <RowMenu
                          items={[
                            {
                              label: quote.activeVersion ? `Editar rascunho (v${quote.draftVersion})` : "Editar rascunho",
                              icon: <IconEdit />,
                              hidden: !quote.draftVersion,
                              onClick: () => router.push(`/painel/orcamentos/${quote.id}/editar`),
                            },
                            { label: "Duplicar", icon: <IconCopy />, onClick: () => onDuplicate(quote) },
                            {
                              label: "Copiar link",
                              icon: <IconLink />,
                              hidden: !quote.publicToken,
                              onClick: () => void copyQuoteLink(quote.publicToken!),
                            },
                            {
                              label: "Abrir página pública",
                              icon: <IconArrowUpRight />,
                              hidden: !quote.publicToken,
                              onClick: () => window.open(`/orcamento/${quote.publicToken}?painel=1`, "_blank", "noopener"),
                            },
                            {
                              label: pdfBusy === quote.id ? "Gerando PDF..." : "Baixar PDF",
                              icon: <IconDownload />,
                              onClick: () => void onPdf(quote),
                            },
                            {
                              label: "Excluir rascunho",
                              icon: <IconTrash />,
                              danger: true,
                              hidden: !canDeleteQuote(quote),
                              onClick: () => setDeleting(quote),
                            },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8}>
                  <div className="empty" style={{ margin: "12px 0" }}>
                    {all.length ? (
                      "Nenhum orçamento encontrado com esses filtros."
                    ) : (
                      <>
                        Nenhum orçamento ainda.
                        <br />
                        <button type="button" className="btn btn-accent btn-sm" onClick={() => router.push("/painel/orcamentos/novo")}>
                          <IconPlus />
                          Criar o primeiro
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <Pagination
          page={currentPage}
          pageSize={PAGE_SIZE}
          total={list.length}
          label="orçamentos"
          onChange={next => {
            setPage(next);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </div>

      {deleting ? (
        <ConfirmDialog
          title="Excluir rascunho?"
          message={
            <>
              O orçamento <b>{formatQuoteNumber(deleting.number)}</b> de <b>{deleting.client}</b> nunca foi publicado e será apagado
              definitivamente.
            </>
          }
          pending={remove.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      ) : null}
    </>
  );
}
