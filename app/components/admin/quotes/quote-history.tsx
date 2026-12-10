"use client";

import { WithHelp } from "../../help";
import { useMemo, useState } from "react";
import { useQuoteJourney } from "@/hooks/use-admin";
import { DEVICE_LABEL, sourceLabel, timeAgo } from "@/lib/analytics";
import { formatDateTime } from "@/lib/quote";
import type { QuoteEvent, QuoteEventType } from "@/types/api";

export const EVENT: Record<QuoteEventType, { label: string; dot: string; group: "cliente" | "alteracao" | "envio" }> = {
  CREATED: { label: "Criado", dot: "bg-[#8a8a8a]", group: "alteracao" },
  UPDATED: { label: "Atualizado", dot: "bg-[#8a8a8a]", group: "alteracao" },
  ITEM_ADDED: { label: "Produto adicionado", dot: "bg-[#8a8a8a]", group: "alteracao" },
  ITEM_REMOVED: { label: "Produto removido", dot: "bg-[#8a8a8a]", group: "alteracao" },
  PUBLISHED: { label: "Publicado", dot: "bg-[#069ed4]", group: "envio" },
  VIEWED: { label: "Link acessado", dot: "bg-[#a78bfa]", group: "cliente" },
  ACCEPTED: { label: "Aceito", dot: "bg-[#5fa37b]", group: "cliente" },
  REJECTED: { label: "Recusado", dot: "bg-[#d64545]", group: "cliente" },
  EXPIRED: { label: "Expirado", dot: "bg-[#f59e0b]", group: "envio" },
  VERSION_CREATED: { label: "Nova versão criada", dot: "bg-[#8a8a8a]", group: "alteracao" },
  VERSION_PUBLISHED: { label: "Nova versão publicada", dot: "bg-[#069ed4]", group: "envio" },
  VERSION_DISCARDED: { label: "Rascunho descartado", dot: "bg-[#8a8a8a]", group: "alteracao" },
  DUPLICATED: { label: "Duplicado", dot: "bg-[#8a8a8a]", group: "alteracao" },
};

const FILTERS = [
  { key: "todos", label: "Tudo" },
  { key: "cliente", label: "Cliente" },
  { key: "envio", label: "Envios" },
  { key: "alteracao", label: "Alterações" },
] as const;

type Filter = (typeof FILTERS)[number]["key"];
const PAGE = 8;

/** Eventos seguidos do mesmo tipo e versão viram uma linha só ("Produto adicionado ×3"). */
type Row = { first: QuoteEvent; items: QuoteEvent[] };

function group(events: QuoteEvent[]) {
  const rows: Row[] = [];
  for (const event of events) {
    const last = rows.at(-1);
    if (last && last.first.type === event.type && last.first.version === event.version) last.items.push(event);
    else rows.push({ first: event, items: [event] });
  }
  return rows;
}

const dayLabel = (iso: string) => {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (date.toDateString() === today.toDateString()) return "Hoje";
  if (date.toDateString() === yesterday.toDateString()) return "Ontem";
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" });
};

/**
 * Histórico compacto: filtros, eventos repetidos agrupados, separação por dia
 * e só os mais recentes visíveis ("Mostrar mais"), com rolagem interna.
 * Com 1.000 eventos a página continua do mesmo tamanho.
 */
export function QuoteHistory({ events }: { events: QuoteEvent[] }) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [visible, setVisible] = useState(PAGE);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const rows = useMemo(() => group(filter === "todos" ? events : events.filter(event => EVENT[event.type].group === filter)), [events, filter]);
  const counts = useMemo(() => {
    const result: Record<Filter, number> = { todos: events.length, cliente: 0, envio: 0, alteracao: 0 };
    events.forEach(event => (result[EVENT[event.type].group] += 1));
    return result;
  }, [events]);
  const shown = rows.slice(0, visible).map((row, index, list) => ({
    row,
    day: dayLabel(row.first.createdAt),
    showDay: index === 0 || dayLabel(list[index - 1].first.createdAt) !== dayLabel(row.first.createdAt),
  }));

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <WithHelp k="quote.history">Histórico</WithHelp>
          </h2>
          <p>{events.length} {events.length === 1 ? "registro" : "registros"}</p>
        </div>
        <div className="history-filter" role="group" aria-label="Filtrar histórico">
          {FILTERS.map(item => (
            <button
              key={item.key}
              type="button"
              aria-pressed={filter === item.key}
              disabled={item.key !== "todos" && !counts[item.key]}
              onClick={() => {
                setFilter(item.key);
                setVisible(PAGE);
              }}
            >
              {item.label}
              {item.key !== "todos" && counts[item.key] ? <span className="ml-1 opacity-60">{counts[item.key]}</span> : null}
            </button>
          ))}
        </div>
      </div>
      <ol className="panel-body m-0 [display:grid] max-h-[440px] grid-cols-[minmax(0,1fr)] list-none gap-0 overflow-y-auto overscroll-contain pt-0!">
        {shown.map(({ row, day, showDay }, index) => {
          const many = row.items.length > 1;
          const expanded = open[row.first.id];
          return (
            <li key={row.first.id} className="contents">
              {showDay ? <div className="history-day">{day}</div> : null}
              <div className="relative [display:grid] grid-cols-[14px_1fr] gap-3 pb-3.5 pt-1">
                {index < shown.length - 1 ? <span className="absolute bottom-0 left-[6px] top-5 w-px bg-(--line)" aria-hidden="true" /> : null}
                <span className={`mt-1.5 size-3 rounded-full ${EVENT[row.first.type].dot}`} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="m-0 flex flex-wrap items-baseline gap-x-1.5 text-[13.5px] font-bold">
                    {EVENT[row.first.type].label}
                    {many ? <span className="rounded-full bg-white/10 px-1.5 text-[11px]">×{row.items.length}</span> : null}
                    {row.first.version ? <span className="font-normal text-(--muted)">· v{row.first.version}</span> : null}
                    <time className="ml-auto text-[11.5px] font-normal text-(--muted)" dateTime={row.first.createdAt} title={formatDateTime(row.first.createdAt)}>
                      {new Date(row.first.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </time>
                  </p>
                  {many && !expanded ? (
                    <button
                      type="button"
                      className="m-0! cursor-pointer border-0 bg-transparent p-0! text-left text-[12.5px]! font-normal! text-(--text-2)! underline decoration-dotted underline-offset-2 hover:text-(--text)!"
                      onClick={() => setOpen(current => ({ ...current, [row.first.id]: true }))}
                    >
                      {row.first.description.replace(/\.$/, "")} e mais {row.items.length - 1}
                    </button>
                  ) : (
                    row.items.map(item => (
                      <p key={item.id} className="m-0 text-[12.5px] text-(--text-2)">
                        {item.description}
                      </p>
                    ))
                  )}
                </div>
              </div>
            </li>
          );
        })}
        {!shown.length ? <li className="py-6 text-center text-[13px] text-(--muted)">Nada neste filtro.</li> : null}
      </ol>
      {rows.length > visible ? (
        <div className="border-t border-(--line) p-2">
          <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => setVisible(current => current + PAGE * 2)}>
            Mostrar mais ({rows.length - visible})
          </button>
        </div>
      ) : null}
    </section>
  );
}

/** O que o cliente deste orçamento fez no catálogo (no mesmo aparelho em que abriu o link). */
export function QuoteJourneyCard({ quoteId, published }: { quoteId: string; published: boolean }) {
  const journey = useQuoteJourney(quoteId);
  if (!published) return null;

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>
            <WithHelp k="quote.journey">O que o cliente viu</WithHelp>
          </h2>
          <p>Produtos abertos no catálogo por quem acessou este orçamento</p>
        </div>
      </div>
      <div className="panel-body [display:grid] gap-3">
        {journey.isPending ? (
          <>
            <div className="skeleton h-3 w-3/5" />
            <div className="skeleton h-3 w-4/5" />
            <div className="skeleton h-3 w-2/5" />
          </>
        ) : journey.isError ? (
          <p className="m-0 text-[13px] text-(--muted)">Não foi possível carregar agora.</p>
        ) : !journey.data.visitors ? (
          <p className="m-0 text-[13px] text-(--muted)">O cliente ainda não abriu o link. Quando abrir, aparece aqui o que mais ele olhou no catálogo.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5">
              {journey.data.sources.map(source => (
                <span key={source} className="tag">
                  {sourceLabel(source)}
                </span>
              ))}
              {journey.data.devices.map(device => {
                const [kind, os, browser] = device.split("|");
                return (
                  <span key={device} className="tag">
                    {DEVICE_LABEL[kind] ?? kind} · {os} · {browser}
                  </span>
                );
              })}
            </div>
            {journey.data.products.length ? (
              <ul className="m-0 [display:grid] list-none gap-2 p-0">
                {journey.data.products.map(product => (
                  <li key={product.productId} className="flex items-center justify-between gap-3 text-[13px]">
                    <span className="min-w-0 truncate">
                      <b>{product.name}</b>
                    </span>
                    <span className="flex-none text-(--muted)">
                      {product.views}× · {timeAgo(product.lastSeen)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[13px] text-(--muted)">Abriu o orçamento, mas ainda não navegou pelos produtos.</p>
            )}
            {journey.data.products.length ? (
              <p className="m-0 rounded-[10px] bg-(--accent-soft) px-3 py-2 text-[12.5px] text-(--accent-text)">
                Dica: ofereça <b>{journey.data.products[0].name}</b> na próxima conversa — foi o que mais chamou a atenção.
              </p>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
