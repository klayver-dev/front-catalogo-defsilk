"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import type { z } from "zod";
import { adminService } from "@/app/services/admin.service";
import { seoGeneralSchema, seoGoogleSchema, seoLocalSchema } from "@/app/schemas/admin.schema";
import { useRedirectMutations, useRedirects, useSaveSettingsPart, useSeoDiagnostics } from "@/hooks/use-admin";
import { errorMessage } from "@/lib/api";
import { siteJsonLd } from "@/lib/structured-data";
import type { Settings, Weekday } from "@/types/api";
import { Help, WithHelp } from "../../help";
import { IconArrowUpRight, IconExternal, IconPlus, IconTrash } from "../../icons";
import { CheckIcon, Counter, ScoreRing, SerpPreview, StatusPill, type Check } from "./previews";
import { Field, Panel, SaveBar, SettingsGate, Tabs, siteHost } from "./shared";

type TabKey = "visao" | "geral" | "local" | "indexacao" | "google";

export function SeoPage() {
  return <SettingsGate label="Carregando o SEO do catálogo">{settings => <SeoCenter settings={settings} />}</SettingsGate>;
}

function SeoCenter({ settings }: { settings: Settings }) {
  const [tab, setTab] = useState<TabKey>("visao");
  const missingUrl = !settings.siteUrl;
  return (
    <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
      <div className="admin-top m-0!">
        <div>
          <h1>SEO e presença digital</h1>
          <p>Como o catálogo aparece no Google, no Bing e para quem pesquisa. Tudo é gerado a partir dos dados reais da loja.</p>
        </div>
        <a className="btn btn-outline btn-sm" href="https://search.google.com/search-console" target="_blank" rel="noreferrer">
          Search Console <IconExternal />
        </a>
      </div>
      {missingUrl ? (
        <p className="alert m-0">
          <b>Falta o endereço do site.</b> Sem ele, sitemap, feed do Google Shopping e links canônicos usam um endereço provisório.{" "}
          <button type="button" className="link-btn" onClick={() => setTab("geral")}>
            Preencher agora
          </button>
        </p>
      ) : null}
      <Tabs<TabKey>
        value={tab}
        onChange={setTab}
        tabs={[
          { key: "visao", label: "Visão geral" },
          { key: "geral", label: "Geral e identidade" },
          { key: "local", label: "Empresa local" },
          { key: "indexacao", label: "Indexação" },
          { key: "google", label: "Google, Bing e medição" },
        ]}
      />
      <div role="tabpanel">
        {tab === "visao" ? <Overview settings={settings} onGo={setTab} /> : null}
        {tab === "geral" ? <GeneralForm settings={settings} /> : null}
        {tab === "local" ? <LocalForm settings={settings} /> : null}
        {tab === "indexacao" ? <Indexing settings={settings} /> : null}
        {tab === "google" ? <GoogleForm settings={settings} /> : null}
      </div>
    </div>
  );
}

/* ---------------- Visão geral: checklist do site + diagnóstico de cada produto ---------------- */

function Overview({ settings, onGo }: { settings: Settings; onGo: (tab: TabKey) => void }) {
  const diagnostics = useSeoDiagnostics();
  const [filter, setFilter] = useState<"todos" | "erros" | "avisos">("todos");
  const [limit, setLimit] = useState(10);
  const siteChecks: (Check & { tab: TabKey })[] = [
    { ok: Boolean(settings.siteUrl), text: "Endereço oficial do site (URL canônica)", level: "error", tab: "geral" },
    { ok: settings.seoTitle.length >= 30 && settings.seoTitle.length <= 60, text: "Título da página inicial com 30–60 caracteres", tab: "geral" },
    { ok: settings.seoDescription.length >= 70 && settings.seoDescription.length <= 160, text: "Descrição da página inicial com 70–160 caracteres", tab: "geral" },
    { ok: settings.seoIndexable, text: "Site liberado para aparecer no Google", level: "error", tab: "geral" },
    { ok: Boolean(settings.logoUrl), text: "Logo da empresa", tab: "geral" },
    { ok: Boolean(settings.faviconUrl), text: "Favicon próprio", level: "info", tab: "geral" },
    { ok: Boolean(settings.googleVerification), text: "Verificado no Google Search Console", tab: "google" },
    { ok: Boolean(settings.bingVerification), text: "Verificado no Bing Webmaster Tools", level: "info", tab: "google" },
    { ok: Boolean(settings.ga4Id || settings.gtmId), text: "Google Analytics 4 ou Tag Manager", level: "info", tab: "google" },
    { ok: settings.indexNowEnabled, text: "IndexNow ligado (avisa o Bing na hora)", level: "info", tab: "indexacao" },
    { ok: !settings.localBusinessEnabled || Boolean(settings.addressCity && settings.addressStreet), text: "Endereço completo da empresa local", tab: "local" },
  ];
  const siteScore = Math.round((siteChecks.filter(check => check.ok).length / siteChecks.length) * 100);

  const products = diagnostics.data?.products ?? [];
  const filtered = products
    .filter(row => (filter === "erros" ? row.issues.some(i => i.level === "error") : filter === "avisos" ? row.issues.some(i => i.level === "warning") : true))
    .sort((a, b) => a.score - b.score);
  const summary = diagnostics.data?.summary;
  const avg = products.length ? Math.round(products.reduce((sum, row) => sum + row.score, 0) / products.length) : 0;

  return (
    <div className="[display:grid] gap-4">
      <div className="mk-overview">
        <Panel title="Configuração do site" help="seo.score" aside={<ScoreRing value={siteScore} label={`Site: ${siteScore} de 100`} />}>
          <ul className="check-list">
            {siteChecks.map(check => (
              <li key={check.text} className={check.ok ? "is-ok" : `is-${check.level ?? "warning"}`}>
                <CheckIcon check={check} />
                <span>{check.text}</span>
                {!check.ok ? (
                  <button type="button" className="link-btn ml-auto" onClick={() => onGo(check.tab)}>
                    Resolver
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
        <div className="[display:grid] content-start gap-4">
          <Panel title="Produtos" help="seo.score" aside={<ScoreRing value={avg} label={`Média dos produtos: ${avg} de 100`} />}>
            {summary ? (
              <div className="mk-stats">
                <div>
                  <b>{summary.ok}</b>
                  <span>sem pendências</span>
                </div>
                <div>
                  <b className="text-[#f0c470]">{summary.warnings}</b>
                  <span>com avisos</span>
                </div>
                <div>
                  <b className="text-[#ff8a8a]">{summary.errors}</b>
                  <span>com erros</span>
                </div>
              </div>
            ) : (
              <div className="skeleton h-14 w-full" />
            )}
          </Panel>
          <Panel title="Buscas com IA" help="seo.ai">
            <p className="m-0 text-[13px] leading-relaxed text-(--text-2)">
              Não existe ajuste secreto para aparecer em respostas de IA. O que ajuda é o mesmo do Google: cada produto com página própria, descrição
              original e completa, fotos com descrição e os dados da empresa preenchidos — tudo o que esta tela verifica.
            </p>
          </Panel>
        </div>
      </div>

      <Panel
        title="Diagnóstico por produto"
        sub="Do pior para o melhor. Clique para editar o SEO do produto."
        aside={
          <div className="history-filter">
            {(
              [
                ["todos", "Todos"],
                ["erros", "Com erros"],
                ["avisos", "Com avisos"],
              ] as const
            ).map(([key, label]) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label}
              </button>
            ))}
          </div>
        }
      >
        {diagnostics.isPending ? (
          <div className="[display:grid] gap-2">
            {[0, 1, 2].map(i => (
              <div key={i} className="skeleton h-14 w-full" />
            ))}
          </div>
        ) : diagnostics.isError ? (
          <p className="m-0 text-[13px] text-(--muted)">{errorMessage(diagnostics.error, "Não foi possível carregar o diagnóstico.")}</p>
        ) : !filtered.length ? (
          <p className="m-0 py-4 text-center text-[13px] text-(--muted)">Nenhum produto neste filtro. 🎉</p>
        ) : (
          <>
            <ul className="diag-list">
              {filtered.slice(0, limit).map(row => (
                <li key={row.id}>
                  <ScoreRing value={row.score} size={44} />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{row.name}</b>
                    <small className="block truncate text-(--muted)">
                      /produto/{row.slug}
                      {!row.active ? " · oculto no catálogo" : !row.seoIndexable ? " · fora do Google" : ""}
                    </small>
                    {row.issues.length ? (
                      <p className="diag-issues">
                        {row.issues.slice(0, 3).map(issue => (
                          <span key={issue.code} className={`is-${issue.level}`}>
                            {issue.message}
                          </span>
                        ))}
                        {row.issues.length > 3 ? <span className="is-info">+{row.issues.length - 3}</span> : null}
                      </p>
                    ) : (
                      <p className="diag-issues">
                        <span className="is-ok">Tudo certo</span>
                      </p>
                    )}
                  </div>
                  <Link className="btn btn-outline btn-sm" href={`/painel?editar=${row.id}`}>
                    Editar
                  </Link>
                </li>
              ))}
            </ul>
            {filtered.length > limit ? (
              <button type="button" className="btn btn-ghost btn-sm mt-2 w-full" onClick={() => setLimit(value => value + 20)}>
                Mostrar mais ({filtered.length - limit} restantes)
              </button>
            ) : null}
          </>
        )}
      </Panel>
    </div>
  );
}

/* ---------------- Geral e identidade ---------------- */

function GeneralForm({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  type In = z.input<typeof seoGeneralSchema>;
  type Out = z.output<typeof seoGeneralSchema>;
  const pick = (s: Settings): In => ({
    seoTitle: s.seoTitle,
    seoDescription: s.seoDescription,
    seoKeywords: s.seoKeywords,
    siteUrl: s.siteUrl,
    businessName: s.businessName,
    legalName: s.legalName,
    logoUrl: s.logoUrl,
    faviconUrl: s.faviconUrl,
    language: s.language || "pt-BR",
    region: s.region || "BR",
    seoIndexable: s.seoIndexable,
  });
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(seoGeneralSchema), defaultValues: pick(settings) });
  const { register, formState, control } = form;
  const v = useWatch({ control });
  const errors = formState.errors;
  const name = v.businessName || settings.storeName;
  const title = v.seoTitle?.trim() || `${settings.storeName} | Embalagens personalizadas`;

  const onSubmit = form.handleSubmit(async values => {
    try {
      const saved = await savePart(values);
      form.reset(pick(saved));
      toast.success("SEO salvo. O Google vê as mudanças na próxima visita dele ao site.");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="[display:grid] gap-4">
      <Panel title="Página inicial no Google" sub="Title tag e meta description do catálogo." bodyClass="seo-grid">
        <div className="form-grid content-start">
          <Field label="Título no Google" help="seo.title" full error={errors.seoTitle?.message} right={<Counter value={v.seoTitle?.length ?? 0} ideal={[30, 60]} max={70} />}>
            <input className="input" placeholder={`Sacolas personalizadas com sua logo | ${settings.storeName}`} {...register("seoTitle")} />
          </Field>
          <Field
            label="Descrição"
            help="seo.description"
            full
            error={errors.seoDescription?.message}
            right={<Counter value={v.seoDescription?.length ?? 0} ideal={[70, 160]} max={170} />}
          >
            <textarea className="min-h-[88px]" placeholder="O que vende, para quem e o diferencial (arte grátis, entrega...)." {...register("seoDescription")} />
          </Field>
          <Field label="Palavras-chave" help="seo.keywords" full hint="Separe por vírgula. Veja em Análises → “O que procuram”.">
            <input className="input" placeholder="sacola personalizada, caixa para delivery" {...register("seoKeywords")} />
          </Field>
          <label className="switch full">
            <input type="checkbox" {...register("seoIndexable")} />
            <i />
            <WithHelp k="seo.indexable">Permitir que o catálogo apareça no Google</WithHelp>
          </label>
        </div>
        <SerpPreview siteName={name} url={siteHost({ ...settings, siteUrl: v.siteUrl ?? "" })} title={title} description={v.seoDescription ?? ""} favicon={v.faviconUrl?.startsWith("https://") ? v.faviconUrl : undefined} />
      </Panel>

      <Panel title="Identidade e endereço do site" sub="Usados nos dados da empresa que o Google lê, no sitemap e no feed.">
        <div className="form-grid">
          <Field label="Endereço do site (URL canônica)" help="seo.siteUrl" full error={errors.siteUrl?.message}>
            <input className="input" placeholder="https://www.suaempresa.com.br" inputMode="url" {...register("siteUrl")} />
          </Field>
          <Field label="Nome comercial" hint={`Em branco: “${settings.storeName}”.`}>
            <input className="input" placeholder={settings.storeName} {...register("businessName")} />
          </Field>
          <Field label="Razão social" hint="Opcional.">
            <input className="input" placeholder="Empresa Ltda." {...register("legalName")} />
          </Field>
          <Field label="Logo (link https)" help="seo.logo" error={errors.logoUrl?.message}>
            <input className="input" placeholder="https://..." {...register("logoUrl")} />
          </Field>
          <Field label="Favicon (link https)" help="seo.favicon" error={errors.faviconUrl?.message}>
            <input className="input" placeholder="https://.../favicon.png" {...register("faviconUrl")} />
          </Field>
          <Field label="Idioma" help="seo.language" error={errors.language?.message}>
            <input className="input" placeholder="pt-BR" {...register("language")} />
          </Field>
          <Field label="País" error={errors.region?.message}>
            <input className="input" placeholder="BR" maxLength={2} {...register("region")} />
          </Field>
        </div>
      </Panel>
      <SaveBar pending={isPending || formState.isSubmitting} dirty={formState.isDirty} />
    </form>
  );
}

/* ---------------- Empresa local (LocalBusiness) ---------------- */

const DAYS: { key: Weekday; label: string }[] = [
  { key: "Mo", label: "Seg" },
  { key: "Tu", label: "Ter" },
  { key: "We", label: "Qua" },
  { key: "Th", label: "Qui" },
  { key: "Fr", label: "Sex" },
  { key: "Sa", label: "Sáb" },
  { key: "Su", label: "Dom" },
];

function LocalForm({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  type In = z.input<typeof seoLocalSchema>;
  type Out = z.output<typeof seoLocalSchema>;
  const pick = (s: Settings): In => ({
    localBusinessEnabled: s.localBusinessEnabled,
    phone: s.phone,
    addressStreet: s.addressStreet,
    addressNumber: s.addressNumber,
    addressDistrict: s.addressDistrict,
    addressCity: s.addressCity,
    addressState: s.addressState,
    addressPostalCode: s.addressPostalCode,
    addressCountry: s.addressCountry || "BR",
    serviceArea: s.serviceArea,
    googleBusinessUrl: s.googleBusinessUrl,
    openingHours: s.openingHours ?? [],
  });
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(seoLocalSchema), defaultValues: pick(settings) });
  const { register, formState, control, setValue } = form;
  const hours = useFieldArray({ control, name: "openingHours" });
  const v = useWatch({ control });
  const errors = formState.errors;
  const site = settings.siteUrl || (typeof window === "undefined" ? "" : window.location.origin);
  const preview = siteJsonLd({ ...settings, ...(v as Partial<Settings>) } as Settings, site)[1];

  const onSubmit = form.handleSubmit(async values => {
    try {
      const saved = await savePart(values);
      form.reset(pick(saved));
      toast.success("Dados da empresa salvos");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="[display:grid] gap-4">
      <Panel
        title="Empresa local"
        help="seo.local"
        sub="Endereço, telefone e horário. Também alimentam o Perfil da Empresa no Google."
        aside={
          <StatusPill state={v.localBusinessEnabled ? (v.addressCity && v.addressStreet ? "ok" : "pending") : "off"}>
            {v.localBusinessEnabled ? (v.addressCity && v.addressStreet ? "Publicando LocalBusiness" : "Falta o endereço") : "Desligado"}
          </StatusPill>
        }
      >
        <div className="form-grid">
          <label className="switch full">
            <input type="checkbox" {...register("localBusinessEnabled")} />
            <i />
            Publicar como empresa local (atendo num endereço ou numa região)
          </label>
          <Field label="Telefone" hint={`Em branco: usa o WhatsApp (+${settings.whatsapp}).`}>
            <input className="input" inputMode="tel" placeholder="+55 11 3333-4444" {...register("phone")} />
          </Field>
          <Field label="Área de atendimento" help="seo.serviceArea">
            <input className="input" placeholder="Todo o Brasil" {...register("serviceArea")} />
          </Field>
          <Field label="Rua" full>
            <input className="input" placeholder="Rua das Embalagens" {...register("addressStreet")} />
          </Field>
          <Field label="Número">
            <input className="input" {...register("addressNumber")} />
          </Field>
          <Field label="Bairro">
            <input className="input" {...register("addressDistrict")} />
          </Field>
          <Field label="Cidade">
            <input className="input" {...register("addressCity")} />
          </Field>
          <Field label="UF" error={errors.addressState?.message}>
            <input className="input" maxLength={2} placeholder="SP" {...register("addressState")} />
          </Field>
          <Field label="CEP" error={errors.addressPostalCode?.message}>
            <input className="input" inputMode="numeric" placeholder="00000-000" {...register("addressPostalCode")} />
          </Field>
          <Field label="Link do Perfil da Empresa no Google" help="seo.business" full error={errors.googleBusinessUrl?.message}>
            <input className="input" placeholder="https://maps.app.goo.gl/..." {...register("googleBusinessUrl")} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Horário de atendimento"
        help="seo.hours"
        aside={
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => hours.append({ days: hours.fields.length ? ["Sa"] : ["Mo", "Tu", "We", "Th", "Fr"], opens: "08:00", closes: hours.fields.length ? "12:00" : "18:00" })}
            disabled={hours.fields.length >= 7}
          >
            <IconPlus /> Adicionar horário
          </button>
        }
      >
        {hours.fields.length ? (
          <div className="[display:grid] gap-3">
            {hours.fields.map((field, index) => {
              const selected = v.openingHours?.[index]?.days ?? [];
              return (
                <div key={field.id} className="hours-row">
                  <div className="day-pick" role="group" aria-label="Dias">
                    {DAYS.map(day => (
                      <button
                        key={day.key}
                        type="button"
                        aria-pressed={selected.includes(day.key)}
                        onClick={() =>
                          setValue(
                            `openingHours.${index}.days`,
                            selected.includes(day.key) ? selected.filter(d => d !== day.key) : DAYS.map(d => d.key).filter(d => d === day.key || selected.includes(d)),
                            { shouldDirty: true, shouldValidate: true },
                          )
                        }
                      >
                        {day.label}
                      </button>
                    ))}
                  </div>
                  <input className="input" type="time" aria-label="Abre" {...register(`openingHours.${index}.opens`)} />
                  <span className="text-(--muted)">às</span>
                  <input className="input" type="time" aria-label="Fecha" {...register(`openingHours.${index}.closes`)} />
                  <button type="button" className="icon-del" onClick={() => hours.remove(index)} aria-label="Remover horário">
                    <IconTrash />
                  </button>
                </div>
              );
            })}
            {errors.openingHours ? <em className="field-error">{errors.openingHours.root?.message ?? errors.openingHours.message ?? "Revise os horários"}</em> : null}
          </div>
        ) : (
          <p className="m-0 text-[13px] text-(--muted)">Nenhum horário. Adicione, por exemplo, Seg–Sex das 8h às 18h.</p>
        )}
      </Panel>

      <Panel title="Dados estruturados gerados" help="seo.structured" sub="Exatamente o que vai para o código da página inicial.">
        <pre className="json-preview">{JSON.stringify(preview, null, 2)}</pre>
      </Panel>
      <SaveBar pending={isPending || formState.isSubmitting} dirty={formState.isDirty} />
    </form>
  );
}

/* ---------------- Indexação: sitemap, robots, IndexNow e redirecionamentos ---------------- */

function Indexing({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  const [sending, setSending] = useState(false);
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const canSend = settings.indexNowEnabled && settings.siteUrl.startsWith("https://") && !/localhost/.test(settings.siteUrl);

  async function toggleIndexNow(enabled: boolean) {
    try {
      await savePart({ indexNowEnabled: enabled });
      toast.success(enabled ? "IndexNow ligado" : "IndexNow desligado");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  }

  async function sendNow() {
    setSending(true);
    try {
      const result = await adminService.indexNow();
      toast.success(`${result.submitted} endereços enviados ao IndexNow`);
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível enviar"));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="[display:grid] gap-4">
      <div className="mk-two">
        <Panel title="Sitemap e robots.txt" help="seo.sitemap" sub="Gerados sozinhos a partir dos produtos visíveis e liberados para o Google.">
          <ul className="link-list">
            <li>
              <span>
                <b>sitemap.xml</b>
                <small>Página inicial + cada produto ativo. Atualiza em até 5 minutos.</small>
              </span>
              <a className="btn btn-outline btn-sm" href={`${origin}/sitemap.xml`} target="_blank" rel="noreferrer">
                Abrir <IconArrowUpRight />
              </a>
            </li>
            <li>
              <span>
                <b>
                  <WithHelp k="seo.robots">robots.txt</WithHelp>
                </b>
                <small>Bloqueia /painel e /orcamento. {settings.seoIndexable ? "" : "Hoje bloqueia o site inteiro."}</small>
              </span>
              <a className="btn btn-outline btn-sm" href={`${origin}/robots.txt`} target="_blank" rel="noreferrer">
                Abrir <IconArrowUpRight />
              </a>
            </li>
          </ul>
          <p className="mb-0 mt-3 text-[12.5px] text-(--muted)">No Search Console, envie o endereço do sitemap em “Sitemaps” uma única vez.</p>
        </Panel>
        <Panel
          title="IndexNow"
          help="seo.indexnow"
          sub="Avisa Bing, Yandex e parceiros a cada produto criado ou alterado."
          aside={<StatusPill state={canSend ? "ok" : settings.indexNowEnabled ? "pending" : "off"}>{canSend ? "Ativo" : settings.indexNowEnabled ? "Falta o endereço https" : "Desligado"}</StatusPill>}
        >
          <label className="switch">
            <input type="checkbox" checked={settings.indexNowEnabled} disabled={isPending} onChange={event => void toggleIndexNow(event.target.checked)} />
            <i />
            Avisar automaticamente
          </label>
          {settings.indexNowKey ? (
            <p className="mb-0 mt-3 text-[12.5px] text-(--muted)">
              Chave publicada em <code>/indexnow-key.txt</code>
            </p>
          ) : null}
          <button type="button" className="btn btn-outline btn-sm mt-3" onClick={sendNow} disabled={!canSend || sending}>
            {sending ? "Enviando..." : "Enviar todas as páginas agora"}
          </button>
        </Panel>
      </div>
      <Redirects />
    </div>
  );
}

function Redirects() {
  const list = useRedirects();
  const { create, remove } = useRedirectMutations();
  const [fromPath, setFrom] = useState("");
  const [toPath, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(15);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const from = fromPath.trim().replace(/^https?:\/\/[^/]+/, "");
    const to = toPath.trim();
    if (!from.startsWith("/") || !(to.startsWith("/") || to.startsWith("https://"))) return toast.warning("Use caminhos começando com / (ex.: /promo-antiga)");
    try {
      await create.mutateAsync({ fromPath: from, toPath: to });
      setFrom("");
      setTo("");
      toast.success("Redirecionamento criado");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível criar"));
    }
  }

  const rows = (list.data ?? []).filter(row => !query || row.fromPath.includes(query) || row.toPath.includes(query));

  return (
    <Panel title="Redirecionamentos 301" help="seo.redirects" sub="Endereços antigos que levam para o novo. Mudanças de endereço de produto entram aqui sozinhas.">
      <form className="redirect-form" onSubmit={submit}>
        <input className="input" placeholder="/endereco-antigo" value={fromPath} onChange={e => setFrom(e.target.value)} aria-label="De" />
        <span aria-hidden="true">→</span>
        <input className="input" placeholder="/produto/novo-endereco" value={toPath} onChange={e => setTo(e.target.value)} aria-label="Para" />
        <button type="submit" className="btn btn-accent btn-sm" disabled={create.isPending}>
          Adicionar
        </button>
      </form>
      {list.isPending ? (
        <div className="skeleton mt-3 h-10 w-full" />
      ) : list.isError ? (
        <p className="m-0 mt-3 text-[13px] text-(--muted)">{errorMessage(list.error, "Não foi possível carregar.")}</p>
      ) : list.data.length ? (
        <>
          {list.data.length > 8 ? <input className="input mt-3" placeholder="Filtrar endereços" value={query} onChange={e => setQuery(e.target.value)} /> : null}
          <ul className="redirect-list">
            {rows.slice(0, limit).map(row => (
              <li key={row.id}>
                <code title={row.fromPath}>{row.fromPath}</code>
                <span aria-hidden="true">→</span>
                <code title={row.toPath}>{row.toPath}</code>
                <small>{row.hits} acesso(s)</small>
                <button
                  type="button"
                  className="icon-del"
                  aria-label={`Remover redirecionamento de ${row.fromPath}`}
                  onClick={() => {
                    if (confirm(`Remover o redirecionamento de ${row.fromPath}? Quem abrir o endereço antigo verá “página não encontrada”.`)) remove.mutate(row.id);
                  }}
                >
                  <IconTrash />
                </button>
              </li>
            ))}
          </ul>
          {rows.length > limit ? (
            <button type="button" className="btn btn-ghost btn-sm mt-2 w-full" onClick={() => setLimit(value => value + 30)}>
              Mostrar mais ({rows.length - limit})
            </button>
          ) : null}
        </>
      ) : (
        <p className="m-0 mt-3 text-[13px] text-(--muted)">Nenhum redirecionamento ainda.</p>
      )}
    </Panel>
  );
}

/* ---------------- Google, Bing e medição ---------------- */

function GoogleForm({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  type In = z.input<typeof seoGoogleSchema>;
  type Out = z.output<typeof seoGoogleSchema>;
  const pick = (s: Settings): In => ({
    googleVerification: s.googleVerification,
    bingVerification: s.bingVerification,
    ga4Id: s.ga4Id,
    gtmId: s.gtmId,
    indexNowEnabled: s.indexNowEnabled,
  });
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(seoGoogleSchema), defaultValues: pick(settings) });
  const { register, formState, control } = form;
  const v = useWatch({ control });
  const errors = formState.errors;

  const onSubmit = form.handleSubmit(async values => {
    try {
      const saved = await savePart(values);
      form.reset(pick(saved));
      toast.success("Integrações salvas. O código entra no site em até 5 minutos.");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  });

  const pill = (value?: string) => <StatusPill state={value ? "ok" : "off"}>{value ? "Configurado" : "Não configurado"}</StatusPill>;

  return (
    <form onSubmit={onSubmit} noValidate className="[display:grid] gap-4">
      <div className="integration-list">
        <Panel title="Google Search Console" help="seo.searchConsole" aside={pill(v.googleVerification)}>
          <Field label="Código de verificação" hint='Search Console → Adicionar propriedade → Prefixo do URL → Tag HTML. Cole o código ou a tag inteira.'>
            <input className="input" placeholder='<meta name="google-site-verification" content="...">' {...register("googleVerification")} />
          </Field>
        </Panel>
        <Panel title="Bing Webmaster Tools" help="seo.bing" aside={pill(v.bingVerification)}>
          <Field label="Código msvalidate.01" hint="Bing → Adicionar site → Meta tag HTML. Também dá para importar direto do Search Console.">
            <input className="input" placeholder='<meta name="msvalidate.01" content="...">' {...register("bingVerification")} />
          </Field>
        </Panel>
        <Panel title="Google Analytics 4" help="seo.ga4" aside={pill(v.ga4Id)}>
          <Field label="ID de medição" error={errors.ga4Id?.message}>
            <input className="input" placeholder="G-XXXXXXXXXX" {...register("ga4Id")} />
          </Field>
        </Panel>
        <Panel title="Google Tag Manager" help="seo.gtm" aside={pill(v.gtmId)}>
          <Field label="ID do contêiner" error={errors.gtmId?.message}>
            <input className="input" placeholder="GTM-XXXXXXX" {...register("gtmId")} />
          </Field>
        </Panel>
      </div>
      <Panel title="Eventos e conversões" help="seo.events">
        <ul className="event-map">
          <li>
            <b>Produto visto</b> <code>view_item</code>
          </li>
          <li>
            <b>Colocou no carrinho</b> <code>add_to_cart</code>
          </li>
          <li>
            <b>Busca no catálogo</b> <code>search</code>
          </li>
          <li>
            <b>Clique no WhatsApp (conversão)</b> <code>generate_lead</code>
          </li>
        </ul>
        <p className="mb-0 mt-3 text-[12.5px] text-(--muted)">
          São os mesmos eventos das Análises — um único rastreador envia para os dois, sem contar em dobro. Campanhas UTM (link rastreável) chegam ao GA4
          automaticamente. Marque <code>generate_lead</code> como conversão no GA4. <Help k="seo.events" />
        </p>
      </Panel>
      <SaveBar pending={isPending || formState.isSubmitting} dirty={formState.isDirty} />
    </form>
  );
}

