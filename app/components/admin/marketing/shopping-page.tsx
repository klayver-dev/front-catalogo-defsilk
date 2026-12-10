"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import type { z } from "zod";
import { merchantSchema } from "@/app/schemas/admin.schema";
import { useSaveSettingsPart, useSeoDiagnostics } from "@/hooks/use-admin";
import { API_URL, errorMessage } from "@/lib/api";
import type { Settings } from "@/types/api";
import { WithHelp } from "../../help";
import { IconCopy, IconExternal } from "../../icons";
import { Pagination } from "../pagination";
import { Field, Panel, SaveBar, SettingsGate } from "./shared";
import { StatusPill } from "./previews";

const PAGE = 10;

export function ShoppingPage() {
  return <SettingsGate label="Carregando o Google Shopping">{settings => <Shopping settings={settings} />}</SettingsGate>;
}

function Shopping({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  const diagnostics = useSeoDiagnostics();
  type In = z.input<typeof merchantSchema>;
  type Out = z.output<typeof merchantSchema>;
  const pick = (s: Settings): In => ({
    merchantEnabled: s.merchantEnabled,
    merchantCenterId: s.merchantCenterId,
    merchantBrandDefault: s.merchantBrandDefault,
    merchantCondition: (s.merchantCondition || "new") as In["merchantCondition"],
  });
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(merchantSchema), defaultValues: pick(settings) });
  const { register, formState, control } = form;
  const enabled = useWatch({ control, name: "merchantEnabled" });
  const [view, setView] = useState<"enviados" | "todos">("enviados");
  const [page, setPage] = useState(1);
  // O feed é servido pela API (sempre atualizado com os produtos).
  const feedUrl = `${API_URL}/seo/feed/google.xml`;

  const onSubmit = form.handleSubmit(async values => {
    try {
      const saved = await savePart(values);
      form.reset(pick(saved));
      toast.success("Google Shopping salvo");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  });

  const products = (diagnostics.data?.products ?? []).filter(row => (view === "enviados" ? row.merchantEnabled : true));
  const summary = diagnostics.data?.summary;
  const merchantErrors = (diagnostics.data?.products ?? []).filter(row => row.merchantEnabled && !row.merchant.eligible).length;

  return (
    <form onSubmit={onSubmit} noValidate className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
      <div className="admin-top m-0!">
        <div>
          <h1>Google Shopping</h1>
          <p>Feed de produtos para o Merchant Center e diagnóstico do que o Google exige.</p>
        </div>
        <a className="btn btn-outline btn-sm" href="https://merchants.google.com/" target="_blank" rel="noreferrer">
          Merchant Center <IconExternal />
        </a>
      </div>

      <p className="alert m-0 text-[13px]">
        <b>Catálogo de orçamento:</b> o Google só aceita anúncios com o preço real que o cliente paga e com o produto disponível para compra nesse
        preço. Envie só produtos com preço fixo de lote — os demais continuam no Google pela pesquisa normal (SEO).{" "}
        <a href="https://support.google.com/merchants/answer/6149970?hl=pt-BR" target="_blank" rel="noreferrer" className="underline">
          Ler as políticas
        </a>
      </p>

      <div className="mk-two">
        <Panel
          title="Configuração"
          aside={<StatusPill state={enabled ? (settings.siteUrl ? "ok" : "pending") : "off"}>{enabled ? (settings.siteUrl ? "Ligado" : "Falta o endereço do site") : "Desligado"}</StatusPill>}
        >
          <div className="form-grid">
            <label className="switch full">
              <input type="checkbox" {...register("merchantEnabled")} />
              <i />
              Usar o Google Shopping
            </label>
            <Field label="ID do Merchant Center" help="merchant.id" error={formState.errors.merchantCenterId?.message}>
              <input className="input" inputMode="numeric" placeholder="123456789" {...register("merchantCenterId")} />
            </Field>
            <Field label="Condição" hint="Embalagem personalizada é sempre “nova”.">
              <select {...register("merchantCondition")}>
                <option value="new">Novo</option>
                <option value="refurbished">Recondicionado</option>
                <option value="used">Usado</option>
              </select>
            </Field>
            <Field label="Marca padrão" help="product.brand" full hint={`Usada quando o produto não tem marca. Em branco: “${settings.businessName || settings.storeName}”.`}>
              <input className="input" placeholder={settings.businessName || settings.storeName} {...register("merchantBrandDefault")} />
            </Field>
          </div>
        </Panel>
        <Panel title="Feed de produtos" help="merchant.feed" sub="Cadastre este endereço no Merchant Center como feed programado (diário).">
          <div className="copy-row">
            <code>{feedUrl}</code>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void navigator.clipboard.writeText(feedUrl).then(() => toast.success("Endereço copiado"))}>
              <IconCopy /> Copiar
            </button>
          </div>
          <div className="mk-stats mt-4">
            <div>
              <b>{summary?.merchantEnabled ?? "–"}</b>
              <span>marcados para o feed</span>
            </div>
            <div>
              <b className="text-(--accent-text)">{summary?.merchantEligible ?? "–"}</b>
              <span>prontos para o Google</span>
            </div>
            <div>
              <b className={merchantErrors ? "text-[#ff8a8a]" : ""}>{diagnostics.data ? merchantErrors : "–"}</b>
              <span>com pendência</span>
            </div>
          </div>
          <a className="btn btn-ghost btn-sm mt-3" href={feedUrl} target="_blank" rel="noreferrer">
            Ver o feed <IconExternal />
          </a>
          <p className="mb-0 mt-2 text-[12px] text-(--muted)">
            Preço = menor lote, enviado como pacote (multipack). Ex.: 100 un. por R$ 50,00. Atualiza sozinho ao editar produtos.
          </p>
        </Panel>
      </div>

      <Panel
        title="Diagnóstico de elegibilidade"
        help="merchant.eligibility"
        sub="Para incluir um produto, abra-o e ligue “Enviar ao Google Shopping” na seção 5. SEO e Google."
        aside={
          <div className="history-filter">
            {(
              [
                ["enviados", "No feed"],
                ["todos", "Todos os produtos"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => {
                  setView(key);
                  setPage(1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        }
      >
        {diagnostics.isPending ? (
          <div className="skeleton h-24 w-full" />
        ) : diagnostics.isError ? (
          <p className="m-0 text-[13px] text-(--muted)">{errorMessage(diagnostics.error, "Não foi possível carregar o diagnóstico.")}</p>
        ) : !products.length ? (
          <p className="m-0 py-4 text-center text-[13px] text-(--muted)">
            {view === "enviados" ? "Nenhum produto marcado para o feed ainda." : "Nenhum produto cadastrado."}
          </p>
        ) : (
          <>
            <ul className="diag-list">
              {products.slice((page - 1) * PAGE, page * PAGE).map(row => (
                <li key={row.id}>
                  <StatusPill state={!row.merchantEnabled ? "off" : row.merchant.eligible ? "ok" : "error"}>
                    {!row.merchantEnabled ? "Fora do feed" : row.merchant.eligible ? "Pronto" : "Pendente"}
                  </StatusPill>
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{row.name}</b>
                    <p className="diag-issues">
                      {row.merchant.issues
                        .filter(issue => issue.code !== "quote_only")
                        .map(issue => (
                          <span key={issue.code} className={`is-${issue.level}`}>
                            {issue.message}
                          </span>
                        ))}
                    </p>
                  </div>
                  <Link className="btn btn-outline btn-sm" href={`/painel?editar=${row.id}`}>
                    Editar
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <Pagination page={page} pageSize={PAGE} total={products.length} onChange={setPage} label="produtos" />
            </div>
          </>
        )}
      </Panel>
      <p className="m-0 text-[12.5px] text-(--muted)">
        <WithHelp k="merchant.eligibility">A aprovação final é sempre do Google</WithHelp>: mesmo sem pendências aqui, o Merchant Center pode pedir ajustes.
      </p>
      <SaveBar pending={isPending || formState.isSubmitting} dirty={formState.isDirty} />
    </form>
  );
}
