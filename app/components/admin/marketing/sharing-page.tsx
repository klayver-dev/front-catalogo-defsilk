"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "react-toastify";
import type { z } from "zod";
import { sharingSchema } from "@/app/schemas/admin.schema";
import { useAdminProducts, useSaveSettingsPart } from "@/hooks/use-admin";
import { errorMessage } from "@/lib/api";
import { productPath } from "@/lib/slug";
import { productDescription } from "@/lib/structured-data";
import type { Settings } from "@/types/api";
import { CheckList, Counter, FacebookPreview, WhatsappPreview } from "./previews";
import { Field, Panel, SaveBar, SettingsGate, siteHost } from "./shared";

export function SharingPage() {
  return <SettingsGate label="Carregando as prévias de compartilhamento">{settings => <Sharing settings={settings} />}</SettingsGate>;
}

function Sharing({ settings }: { settings: Settings }) {
  const { savePart, isPending } = useSaveSettingsPart();
  const products = useAdminProducts();
  const [productId, setProductId] = useState("");
  type In = z.input<typeof sharingSchema>;
  type Out = z.output<typeof sharingSchema>;
  const pick = (s: Settings): In => ({ seoImageUrl: s.seoImageUrl, ogTitle: s.ogTitle, ogDescription: s.ogDescription });
  const form = useForm<In, unknown, Out>({ resolver: zodResolver(sharingSchema), defaultValues: pick(settings) });
  const { register, formState, control } = form;
  const v = useWatch({ control });
  const host = siteHost(settings);
  const homeTitle = v.ogTitle?.trim() || settings.seoTitle || `${settings.storeName} | Embalagens personalizadas`;
  const homeDescription = v.ogDescription?.trim() || settings.seoDescription;
  const image = v.seoImageUrl?.trim() ?? "";

  const product = (products.data ?? []).find(item => item.id === productId);
  const shown = product
    ? {
        title: product.seoTitle || `${product.name} | ${settings.businessName || settings.storeName}`,
        description: productDescription(product),
        image: product.images[0]?.url ?? image,
        link: `https://${host}${productPath(product)}`,
      }
    : { title: homeTitle, description: homeDescription, image, link: `https://${host}/` };

  const onSubmit = form.handleSubmit(async values => {
    try {
      const saved = await savePart(values);
      form.reset(pick(saved));
      toast.success("Compartilhamento salvo. WhatsApp e redes podem levar alguns dias para trocar a prévia em cache.");
    } catch (error) {
      toast.error(errorMessage(error, "Não foi possível salvar"));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
      <div className="admin-top m-0!">
        <div>
          <h1>Compartilhamento</h1>
          <p>Como o link do catálogo e dos produtos aparece no WhatsApp, Instagram e Facebook (Open Graph).</p>
        </div>
      </div>
      <div className="seo-grid">
        <div className="[display:grid] content-start gap-4">
          <Panel title="Prévia do link" help="share.og" sub="Título, descrição e imagem do cartão do link.">
            <div className="form-grid">
              <Field label="Imagem de compartilhamento" help="share.image" full error={formState.errors.seoImageUrl?.message} hint="1200×630 px, link https. Produtos usam a própria foto de capa.">
                <input className="input" placeholder="https://..." {...register("seoImageUrl")} />
              </Field>
              <Field label="Título nas redes" full error={formState.errors.ogTitle?.message} right={<Counter value={v.ogTitle?.length ?? 0} ideal={[25, 70]} max={90} />} hint="Em branco: usa o título do Google.">
                <input className="input" placeholder={settings.seoTitle || settings.storeName} {...register("ogTitle")} />
              </Field>
              <Field label="Descrição nas redes" full error={formState.errors.ogDescription?.message} right={<Counter value={v.ogDescription?.length ?? 0} ideal={[50, 160]} max={200} />} hint="Em branco: usa a descrição do Google.">
                <textarea className="min-h-[76px]" placeholder={settings.seoDescription || "Frase curta que convide a abrir o catálogo."} {...register("ogDescription")} />
              </Field>
            </div>
          </Panel>
          <Panel title="Checklist">
            <CheckList
              checks={[
                { ok: image.startsWith("https://"), text: "Imagem de compartilhamento definida", level: "error" },
                { ok: homeTitle.length <= 70, text: "Título cabe no cartão (até 70 caracteres)" },
                { ok: Boolean(homeDescription), text: "Descrição preenchida" },
                { ok: Boolean(settings.siteUrl), text: "Endereço oficial do site definido (Marketing → SEO)", level: "info" },
              ]}
            />
          </Panel>
        </div>
        <div className="[display:grid] content-start gap-4">
          <label className="field">
            <span>Ver prévia de</span>
            <select value={productId} onChange={event => setProductId(event.target.value)}>
              <option value="">Página inicial do catálogo</option>
              {(products.data ?? [])
                .filter(item => item.active)
                .map(item => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </select>
          </label>
          <WhatsappPreview title={shown.title} description={shown.description} image={shown.image} host={host} link={shown.link} />
          <FacebookPreview title={shown.title} description={shown.description} image={shown.image} host={host} />
          <p className="m-0 text-[12px] text-(--muted)">
            Prévia aproximada. Cada app desenha o cartão do seu jeito e guarda a prévia em cache por alguns dias.
          </p>
        </div>
      </div>
      <SaveBar pending={isPending || formState.isSubmitting} dirty={formState.isDirty} />
    </form>
  );
}
