"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { adminService } from "@/app/services/admin.service";
import { settingsSchema, type SettingsFormInput, type SettingsFormOutput } from "@/app/schemas/admin.schema";
import { useSaveSettingsPart } from "@/hooks/use-admin";
import { useQuery } from "@tanstack/react-query";
import { catalogService } from "@/app/services/catalog.service";
import { catalogKeys } from "@/hooks/use-catalog";
import { errorMessage } from "@/lib/api";
import { toast } from "react-toastify";
import type { Settings } from "@/types/api";
import { PageLoader } from "./page-loader";
import { WithHelp } from "../help";
import type { HelpKey } from "@/lib/help-texts";
import { IntegrationsPanel } from "./integrations/integrations-panel";

export function SettingsPage() {
  // Sempre relê do banco ao abrir a tela: o formulário nunca começa com dados antigos do cache.
  const settings = useQuery({ queryKey: catalogKeys.settings, queryFn: catalogService.settings, staleTime: 0, refetchOnMount: "always" });

  if (settings.isPending || (settings.isFetching && !settings.isFetchedAfterMount)) {
    return <PageLoader label="Buscando as configurações da loja" variant="form" />;
  }
  if (settings.isError) {
    return (
      <div className="empty">
        {errorMessage(settings.error, "Não foi possível carregar as configurações.")}
        <br />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void settings.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return <SettingsForm initial={settings.data} />;
}

function Field({ label, error, hint, full, help, children }: { label: string; error?: string; hint?: string; full?: boolean; help?: HelpKey; children: React.ReactNode }) {
  return (
    <label className={`field${full ? " full" : ""}`}>
      <span>{help ? <WithHelp k={help}>{label}</WithHelp> : label}</span>
      {children}
      {error ? <em className="field-error">{error}</em> : hint ? <em>{hint}</em> : null}
    </label>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { savePart } = useSaveSettingsPart();
  const [downloading, setDownloading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormInput, unknown, SettingsFormOutput>({ resolver: zodResolver(settingsSchema), defaultValues: {
      storeName: initial.storeName,
      whatsapp: initial.whatsapp,
      instagram: initial.instagram,
      heroTitle: initial.heroTitle,
      heroHighlight: initial.heroHighlight,
    },
  });

  const onSubmit = handleSubmit(async values => {
    try {
      // Só os dados da loja: SEO e integrações têm telas próprias e não são apagados.
      const saved = await savePart(values);
      reset({ storeName: saved.storeName, whatsapp: saved.whatsapp, instagram: saved.instagram, heroTitle: saved.heroTitle, heroHighlight: saved.heroHighlight });
      toast.success("Configurações salvas");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar as configurações"));
    }
  });

  async function downloadBackup() {
    setDownloading(true);
    try {
      const data = await adminService.backup();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      link.download = `defsilk-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível gerar o backup"));
    } finally {
      setDownloading(false);
    }
  }

  async function cleanupMedia() {
    setCleaning(true);
    try {
      const { removed } = await adminService.cleanupMedia();
      toast.success(removed ? `${removed} arquivo(s) sem uso removido(s)` : "Nenhum arquivo sem uso encontrado");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível limpar os arquivos"));
    } finally {
      setCleaning(false);
    }
  }

  const cls = (name: keyof SettingsFormInput) => `input${errors[name] ? " has-error" : ""}`;

  return (
    <>
    <form onSubmit={onSubmit} noValidate>
      <div className="admin-top">
        <div>
          <h1>Configurações</h1>
          <p>Dados da loja, integrações e manutenção. SEO e compartilhamento ficam em Marketing.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-head">
          <h2>Loja</h2>
        </div>
        <div className="panel-body form-grid">
          <Field label="Nome da loja" error={errors.storeName?.message}>
            <input className={cls("storeName")} {...register("storeName")} />
          </Field>
          <Field label="WhatsApp que recebe os pedidos" help="settings.whatsapp" error={errors.whatsapp?.message} hint="Com DDI e DDD, só números. Ex.: 5511999998888">
            <input className={cls("whatsapp")} inputMode="tel" {...register("whatsapp")} />
          </Field>
          <Field label="Link do Instagram" error={errors.instagram?.message}>
            <input className={cls("instagram")} {...register("instagram")} />
          </Field>
          <Field label="Título do banner" help="settings.hero" error={errors.heroTitle?.message} full>
            <input className={cls("heroTitle")} {...register("heroTitle")} />
          </Field>
          <Field label="Destaque do banner (fundo verde)" error={errors.heroHighlight?.message} full>
            <input className={cls("heroHighlight")} {...register("heroHighlight")} />
          </Field>
        </div>
      </section>
      <div className="savebar">
        <button type="submit" className="btn btn-accent" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar dados da loja"}
        </button>
      </div>
    </form>

    <IntegrationsPanel />

    <>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>
              <WithHelp k="settings.backup">Backup</WithHelp>
            </h2>
            <p>Os dados ficam salvos no banco da loja. Baixe uma cópia em JSON quando quiser.</p>
          </div>
        </div>
        <div className="panel-body toolbar">
          <button type="button" className="btn btn-outline" onClick={downloadBackup} disabled={downloading}>
            {downloading ? "Gerando..." : "Baixar backup"}
          </button>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Armazenamento de fotos e vídeos</h2>
            <p>Ao excluir um produto ou trocar uma foto, o arquivo antigo é apagado automaticamente. Use este botão para remover alguma sobra.</p>
          </div>
        </div>
        <div className="panel-body toolbar">
          <button type="button" className="btn btn-outline" onClick={cleanupMedia} disabled={cleaning}>
            {cleaning ? "Limpando..." : "Remover arquivos sem uso"}
          </button>
        </div>
      </section>
    </>
    </>
  );
}
