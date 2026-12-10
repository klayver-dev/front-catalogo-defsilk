"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import { useAdminProducts, useAnalytics, useInterestedVisitors } from "@/hooks/use-admin";
import type { HelpKey } from "@/lib/help-texts";
import { DEVICE_LABEL, WEEKDAYS_LONG, delta, fmtInt, pct, sourceLabel, temperature, timeAgo } from "@/lib/analytics";
import { errorMessage } from "@/lib/api";
import { trackedLink } from "@/lib/tracker";
import { productPath } from "@/lib/slug";
import { formatQuoteNumber } from "@/lib/quote";
import type { AnalyticsReport, InterestedVisitor } from "@/types/api";
import { Help, WithHelp } from "../../help";
import { Pagination } from "../pagination";
import {
  IconCart,
  IconChart,
  IconCopy,
  IconFile,
  IconFlame,
  IconGlobe,
  IconInstagram,
  IconLink,
  IconMonitor,
  IconPhone,
  IconSearch,
  IconUsers,
  IconWhatsapp,
} from "../../icons";
import { PageLoader } from "../page-loader";
import { BarChart, BarList, Heatmap } from "./charts";

const PERIODS = [
  { days: 1, label: "24h" },
  { days: 7, label: "7 dias" },
  { days: 30, label: "30 dias" },
  { days: 90, label: "90 dias" },
];

function sourceIcon(source: string) {
  if (source === "instagram") return <IconInstagram />;
  if (source === "whatsapp") return <IconWhatsapp />;
  if (source === "direto") return <IconLink />;
  return <IconGlobe />;
}

function deviceIcon(device: string) {
  return device === "desktop" ? <IconMonitor /> : <IconPhone />;
}

function Panel({
  title,
  sub,
  children,
  aside,
  className = "",
  help,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  aside?: ReactNode;
  className?: string;
  help?: HelpKey;
}) {
  return (
    <section className={`panel m-0! min-w-0 ${className}`}>
      <div className="panel-head">
        <div className="min-w-0">
          <h2>{help ? <WithHelp k={help}>{title}</WithHelp> : title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {aside}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-[12px] text-(--muted)">sem comparação</span>;
  const up = value >= 0;
  return (
    <span className={`text-[12px] font-bold ${up ? "text-(--accent-text)" : "text-[#ff8a8a]"}`}>
      {up ? "▲" : "▼"} {Math.abs(value)}% <span className="font-normal text-(--muted)">vs. período anterior</span>
    </span>
  );
}

export function AnalyticsDashboard() {
  const [days, setDays] = useState(30);
  const report = useAnalytics(days);

  if (report.isPending) return <PageLoader label="Juntando os acessos do catálogo" variant="dashboard" />;
  if (report.isError) {
    return (
      <div className="empty">
        {errorMessage(report.error, "Não foi possível carregar as análises.")}
        <br />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void report.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  }

  const data = report.data;
  return (
    <div className={`[display:grid] grid-cols-[minmax(0,1fr)] gap-4 transition-opacity ${report.isPlaceholderData ? "opacity-60" : ""}`}>
      <div className="admin-top m-0!">
        <div>
          <h1>Análises</h1>
          <p>
            Cada pessoa conta uma vez por período, mesmo abrindo várias vezes.{" "}
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="live-dot" aria-hidden="true" /> atualizado {timeAgo(data.generatedAt)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="segmented" role="tablist" aria-label="Período">
            {PERIODS.map(period => (
              <button key={period.days} type="button" role="tab" aria-selected={days === period.days} onClick={() => setDays(period.days)}>
                {period.label}
              </button>
            ))}
          </div>
          <Help k="analytics.period" />
        </div>
      </div>

      {data.totals.visitors === 0 ? <EmptyNotice /> : null}

      <Kpis data={data} />

      <div className="analytics-grid">
        <Panel title="Funil de interesse" sub="Do primeiro acesso até chamar no WhatsApp" help="analytics.funnel">
          <Funnel data={data} />
        </Panel>
        <Panel title="Visitantes por dia" sub="Pessoas diferentes em cada dia" className="span-2" help="analytics.daily">
          <BarChart
            data={data.daily.map(row => ({ key: row.day, value: row.visitors }))}
            tickEvery={data.daily.length > 14 ? Math.ceil(data.daily.length / 8) : 1}
            label={key => key.slice(8, 10) + "/" + key.slice(5, 7)}
            tipLabel={(key, value) => (
              <>
                {new Date(`${key}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })} · <b>{value}</b>{" "}
                {value === 1 ? "visitante" : "visitantes"}
              </>
            )}
          />
        </Panel>
      </div>

      <Hours data={data} />

      <div className="analytics-grid">
        <Panel title="De onde vieram" sub="Origem da visita" help="analytics.sources">
          {data.sources.length ? (
            <BarList
              total={data.sources.reduce((sum, row) => sum + row.visitors, 0)}
              items={data.sources.map(row => ({
                key: row.source,
                label: sourceLabel(row.source),
                icon: sourceIcon(row.source),
                value: row.visitors,
                extra: row.whatsapp ? (
                  <span className="text-[11.5px] text-(--accent-text)" title="Chamaram no WhatsApp">
                    {row.whatsapp} no zap
                  </span>
                ) : null,
              }))}
            />
          ) : (
            <NoData />
          )}
          <p className="mt-4 mb-0 text-[12px] leading-relaxed text-(--muted)">
            O WhatsApp esconde a origem dos links: quem vem de lá aparece como “Direto”. Use o gerador de link abaixo para separar.
          </p>
        </Panel>
        <Panel title="Como acessam" sub="Aparelho e navegador" help="analytics.devices">
          {data.devices.length ? (
            <>
              <BarList
                total={data.devices.reduce((sum, row) => sum + row.visitors, 0)}
                items={data.devices.map(row => ({ key: row.device, label: DEVICE_LABEL[row.device] ?? row.device, icon: deviceIcon(row.device), value: row.visitors }))}
              />
              <div className="mt-5 flex flex-wrap gap-1.5">
                {data.systems.map(row => (
                  <span key={`${row.os}-${row.browser}`} className="tag">
                    {row.os} · {row.browser === "Instagram" || row.browser === "Facebook" ? `app do ${row.browser}` : row.browser} <b className="ml-1">{row.visitors}</b>
                  </span>
                ))}
              </div>
            </>
          ) : (
            <NoData />
          )}
        </Panel>
        <Panel title="O que procuram" sub="Termos digitados na busca" help="analytics.searches">
          {data.searches.length ? (
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {data.searches.map(row => (
                <li key={row.term} className="tag">
                  <IconSearch className="mr-1 size-3" />
                  {row.term} <b className="ml-1">{row.visitors}</b>
                </li>
              ))}
            </ul>
          ) : (
            <NoData text="Nenhuma busca ainda." />
          )}
        </Panel>
      </div>

      <TopProducts data={data} />

      <div className="analytics-grid">
        <Panel title="Clientes interessados" sub="Quem mais demonstrou interesse — chame antes que esfrie" className="span-2" help="analytics.leads">
          <Visitors days={days} />
        </Panel>
        <LinkBuilder />
      </div>
    </div>
  );
}

function NoData({ text = "Sem acessos no período." }: { text?: string }) {
  return <p className="m-0 py-6 text-center text-[13px] text-(--muted)">{text}</p>;
}

function EmptyNotice() {
  return (
    <div className="alert flex items-start gap-3">
      <IconChart className="mt-0.5 size-5 flex-none" />
      <span>
        Ainda não há acessos neste período. A contagem começa a partir de agora: cada pessoa que abrir o catálogo aparece aqui. Seus próprios acessos
        (deste navegador, logado no painel) não contam.
      </span>
    </div>
  );
}

function Kpis({ data }: { data: AnalyticsReport }) {
  const { totals: t, previous: p } = data;
  const items = [
    { help: "analytics.visitors" as const, label: "Visitantes únicos", value: t.visitors, delta: delta(t.visitors, p.visitors), icon: <IconUsers /> },
    { help: "analytics.sessions" as const, label: "Visitas", value: t.sessions, delta: delta(t.sessions, p.sessions), icon: <IconChart />, hint: `${fmtInt(t.pageViews)} páginas abertas` },
    { help: "analytics.productVisitors" as const, label: "Viram produtos", value: t.productVisitors, delta: delta(t.productVisitors, p.productVisitors), icon: <IconSearch />, hint: `${pct(t.productVisitors, t.visitors)}% dos visitantes` },
    { help: "analytics.whatsapp" as const, label: "Chamaram no WhatsApp", value: t.whatsappVisitors, delta: delta(t.whatsappVisitors, p.whatsappVisitors), icon: <IconWhatsapp />, hint: `${pct(t.whatsappVisitors, t.visitors)}% de conversão` },
    { help: "analytics.returning" as const, label: "Voltaram", value: t.returning, delta: delta(t.returning, p.returning), icon: <IconFlame />, hint: "mais de uma visita" },
  ];
  return (
    <div className="kpis">
      {items.map(item => (
        <div key={item.label} className="kpi">
          <small>
            {item.icon}
            {item.label}
            <Help k={item.help} />
          </small>
          <strong>{fmtInt(item.value)}</strong>
          {item.hint ? <span className="text-[12px] text-(--muted)">{item.hint}</span> : null}
          <Delta value={item.delta} />
        </div>
      ))}
    </div>
  );
}

function Funnel({ data }: { data: AnalyticsReport }) {
  const t = data.totals;
  const steps = [
    { label: "Entraram no catálogo", value: t.visitors, icon: <IconUsers /> },
    { label: "Abriram um produto", value: t.productVisitors, icon: <IconSearch /> },
    { label: "Colocaram no carrinho", value: t.cartVisitors, icon: <IconCart /> },
    { label: "Chamaram no WhatsApp", value: t.whatsappVisitors, icon: <IconWhatsapp /> },
  ];
  const max = Math.max(1, steps[0].value);
  return (
    <ol className="m-0 [display:grid] list-none gap-3 p-0">
      {steps.map((step, index) => {
        const prev = index ? steps[index - 1].value : 0;
        return (
          <li key={step.label} className="[display:grid] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold [&_svg]:size-4 [&_svg]:text-(--muted)">
              {step.icon}
              {step.label}
            </span>
            <span className="text-[13.5px]">
              <b>{fmtInt(step.value)}</b>
              {index ? <span className="ml-2 text-[12px] text-(--muted)">{pct(step.value, prev)}% da etapa anterior</span> : null}
            </span>
            <div className="col-span-2 h-2.5 overflow-hidden rounded-full bg-(--surface-3)">
              <div
                className="h-full rounded-full bg-(--accent) transition-[width] duration-700 ease-out"
                style={{ width: `${(step.value / max) * 100}%`, opacity: 1 - index * 0.14 }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Hours({ data }: { data: AnalyticsReport }) {
  const peakHour = data.hours.reduce((best, row) => (row.visitors > best.visitors ? row : best), data.hours[0]);
  const byDay = data.heatmap.map((row, dow) => ({ dow, total: row.reduce((sum, value) => sum + value, 0) }));
  const peakDay = byDay.reduce((best, row) => (row.total > best.total ? row : best), byDay[0]);
  const has = peakHour.visitors > 0;

  return (
    <div className="analytics-grid">
      <Panel
        title="Horários mais acessados"
        help="analytics.hours"
        sub="Visitantes únicos por hora (horário de Brasília)"
        aside={
          has ? (
            <span className="tag tag-accent">
              Pico: {peakHour.hour}h–{peakHour.hour + 1}h
            </span>
          ) : null
        }
      >
        <BarChart
          data={data.hours.map(row => ({ key: String(row.hour), value: row.visitors }))}
          highlight={has ? peakHour.hour : undefined}
          tickEvery={3}
          label={key => `${key}h`}
          tipLabel={(key, value) => (
            <>
              {key}h–{Number(key) + 1}h · <b>{value}</b> {value === 1 ? "visitante" : "visitantes"}
            </>
          )}
        />
      </Panel>
      <Panel
        title="Dia × horário"
        help="analytics.heatmap"
        sub="Quanto mais forte, mais gente no catálogo"
        className="span-2"
        aside={has ? <span className="tag tag-accent">Melhor dia: {WEEKDAYS_LONG[peakDay.dow]}</span> : null}
      >
        <Heatmap matrix={data.heatmap} />
        {has ? (
          <p className="mt-3 mb-0 text-[12.5px] text-(--text-2)">
            Dica: poste no Instagram e responda o WhatsApp perto das <b>{peakHour.hour}h</b>, quando mais clientes estão olhando o catálogo.
          </p>
        ) : null}
      </Panel>
    </div>
  );
}

function TopProducts({ data }: { data: AnalyticsReport }) {
  const max = Math.max(1, ...data.products.map(row => row.visitors));
  return (
    <Panel title="Produtos mais vistos" sub="Pessoas diferentes que abriram cada produto (abrir 10 vezes conta 1)" help="analytics.topProducts">
      {data.products.length ? (
        <ol className="m-0 [display:grid] list-none gap-1 p-0">
          <li className="top-row top-head" aria-hidden="true">
            <span>#</span>
            <span>Produto</span>
            <span>Pessoas</span>
            <span className="max-[720px]:hidden">Aberturas</span>
            <span>Carrinho</span>
            <span>WhatsApp</span>
          </li>
          {data.products.map((row, index) => (
            <li key={row.id} className="top-row">
              <span className="text-[13px] font-bold text-(--muted)">{index + 1}</span>
              <span className="flex min-w-0 items-center gap-3">
                {row.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- miniatura vinda do Blob
                  <img src={row.imageUrl} alt="" className="size-10 flex-none rounded-[8px] object-cover" />
                ) : (
                  <span className="size-10 flex-none rounded-[8px] bg-(--surface-3)" />
                )}
                <span className="[display:grid] min-w-0 flex-1 gap-1">
                  <b className="truncate text-[13.5px]">{row.name}</b>
                  <span className="h-1 overflow-hidden rounded-full bg-(--surface-3)">
                    <span className="block h-full rounded-full bg-(--accent)" style={{ width: `${(row.visitors / max) * 100}%` }} />
                  </span>
                </span>
              </span>
              <b className="text-[15px]">{fmtInt(row.visitors)}</b>
              <span className="text-(--muted) max-[720px]:hidden">{fmtInt(row.views)}</span>
              <span className={row.carts ? "" : "text-(--muted)"}>{fmtInt(row.carts)}</span>
              <span className={row.whatsapp ? "font-bold text-(--accent-text)" : "text-(--muted)"}>{fmtInt(row.whatsapp)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <NoData text="Nenhum produto aberto no período." />
      )}
    </Panel>
  );
}

const TEMPS = [
  { value: "", label: "Todos" },
  { value: "quente", label: "Quentes" },
  { value: "morno", label: "Mornos" },
  { value: "frio", label: "Frios" },
];
const LEADS_PAGE = 6;

/** Paginado no servidor: com 10 mil visitantes a tela carrega só 6 por vez. */
function Visitors({ days }: { days: number }) {
  const [page, setPage] = useState(1);
  const [temp, setTemp] = useState("");
  const [lastKey, setLastKey] = useState(days);
  // Trocou o período: volta para a primeira página.
  if (lastKey !== days) {
    setLastKey(days);
    setPage(1);
  }
  const query = useInterestedVisitors({ days, page, pageSize: LEADS_PAGE, temperature: temp || undefined });
  const listRef = useRef<HTMLDivElement>(null);

  function goTo(next: number) {
    setPage(next);
    listRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  return (
    <div ref={listRef} className="[display:grid] gap-3">
      <div className="history-filter" role="group" aria-label="Filtrar por temperatura">
        {TEMPS.map(item => (
          <button
            key={item.value}
            type="button"
            aria-pressed={temp === item.value}
            onClick={() => {
              setTemp(item.value);
              setPage(1);
            }}
          >
            {item.label}
          </button>
        ))}
        {query.data ? <span className="ml-auto self-center text-[12px] text-(--muted)">{fmtInt(query.data.total)} no período</span> : null}
      </div>
      {query.isPending ? (
        <div className="[display:grid] gap-2.5" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="lead-card [display:grid] gap-2">
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-3 w-64" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <NoData text={errorMessage(query.error, "Não foi possível carregar os clientes.")} />
      ) : (
        <div className={query.isPlaceholderData ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <VisitorList visitors={query.data.items} />
          <div className="mt-3">
            <Pagination page={page} pageSize={LEADS_PAGE} total={query.data.total} onChange={goTo} label="clientes" />
          </div>
        </div>
      )}
    </div>
  );
}

function VisitorList({ visitors }: { visitors: InterestedVisitor[] }) {
  if (!visitors.length) return <NoData text="Assim que alguém olhar produtos, aparece aqui com o que interessou." />;
  return (
    <ul className="m-0 [display:grid] list-none gap-2.5 p-0">
      {visitors.map((visitor, index) => {
        const temp = temperature(visitor.score);
        return (
          <li key={`${visitor.visitorId}-${index}`} className="lead-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="avatar size-9! text-[12px]!">{visitor.visitorId.slice(0, 2)}</span>
              <div className="min-w-0 flex-1">
                <b className="text-[14px]">
                  {visitor.quoteClient ? visitor.quoteClient : `Visitante ${visitor.visitorId}`}
                </b>
                <p className="m-0 flex flex-wrap items-center gap-x-2 text-[12px] text-(--muted) [&_svg]:size-3.5">
                  <span className="inline-flex items-center gap-1">
                    {sourceIcon(visitor.source)}
                    {sourceLabel(visitor.source)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    {deviceIcon(visitor.device)}
                    {DEVICE_LABEL[visitor.device] ?? visitor.device} · {visitor.os}
                  </span>
                  <span>visto {timeAgo(visitor.lastSeen)}</span>
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-[3px] text-[11.5px] font-bold ${temp.tone}`}>{temp.label}</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[12px]">
              <span className="tag">{visitor.sessions} {visitor.sessions === 1 ? "visita" : "visitas"}</span>
              <span className="tag">{visitor.products} {visitor.products === 1 ? "produto" : "produtos"}</span>
              {visitor.carts ? <span className="tag tag-accent">carrinho ×{visitor.carts}</span> : null}
              {visitor.whatsapp ? <span className="tag tag-accent">chamou no zap</span> : null}
              {visitor.quoteNumber ? (
                <a className="tag tag-accent inline-flex items-center gap-1" href={`/painel/orcamentos/${visitor.quoteId}`}>
                  <IconFile className="size-3" /> orçamento {formatQuoteNumber(visitor.quoteNumber)}
                </a>
              ) : null}
            </div>
            {visitor.interests.length ? (
              <p className="mt-2 mb-0 text-[12.5px] text-(--text-2)">
                Interessado em:{" "}
                {visitor.interests.map((item, index) => (
                  <span key={item.productId}>
                    {index ? ", " : ""}
                    <b>{item.name}</b>
                    {item.views > 1 ? <span className="text-(--muted)"> ({item.views}×)</span> : null}
                  </span>
                ))}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

const LINK_SOURCES = [
  { value: "instagram", label: "Instagram (bio, stories)" },
  { value: "whatsapp", label: "WhatsApp (status, grupos)" },
  { value: "facebook", label: "Facebook" },
  { value: "google", label: "Google / anúncio" },
  { value: "tiktok", label: "TikTok" },
  { value: "email", label: "E-mail" },
];

/** Gera um link do catálogo com ?utm_source=... para saber exatamente de onde veio cada visita. */
function LinkBuilder() {
  const products = useAdminProducts();
  const [source, setSource] = useState("instagram");
  const [productId, setProductId] = useState("");
  const [campaign, setCampaign] = useState("");
  const link = useMemo(() => {
    if (typeof window === "undefined") return "";
    const chosen = (products.data ?? []).find(product => product.id === productId);
    const base = `${window.location.origin}${chosen ? productPath(chosen) : "/"}`;
    return trackedLink(base, source, campaign.trim().toLowerCase().replace(/\s+/g, "-"));
  }, [source, productId, campaign, products.data]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  }

  return (
    <Panel title="Link rastreável" sub="Use na bio, no status ou no anúncio para saber de onde veio cada cliente" help="analytics.link">
      <div className="[display:grid] min-w-0 grid-cols-[minmax(0,1fr)] gap-3 [&_select]:w-full [&_select]:min-w-0">
        <label className="field">
          <span>Onde vai postar</span>
          <select className="input" value={source} onChange={event => setSource(event.target.value)}>
            {LINK_SOURCES.map(item => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Abrir em</span>
          <select className="input" value={productId} onChange={event => setProductId(event.target.value)}>
            <option value="">Página inicial do catálogo</option>
            {(products.data ?? []).filter(product => product.active).map(product => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Campanha (opcional)</span>
          <input className="input" placeholder="ex.: black-friday" value={campaign} onChange={event => setCampaign(event.target.value)} />
        </label>
        <div className="flex items-center gap-2 rounded-[10px] border border-(--line) bg-black px-3 py-2">
          <code className="min-w-0 flex-1 truncate text-[12px] text-(--text-2)">{link}</code>
          <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
            <IconCopy />
            Copiar
          </button>
        </div>
      </div>
    </Panel>
  );
}
