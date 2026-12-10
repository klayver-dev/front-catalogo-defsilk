"use client";

import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import type { ProductFormInput } from "@/app/schemas/product-form.schema";
import { useSettings } from "@/hooks/use-catalog";
import { plain, slugify } from "@/lib/slug";
import { WithHelp } from "../help";
import { CheckList, Counter, SerpPreview, type Check } from "./marketing/previews";

/** 5. SEO e Google: como o produto aparece na pesquisa e no Google Shopping. */
export function ProductSeoFields({ imageCount, imagesWithoutAlt }: { imageCount: number; imagesWithoutAlt: number }) {
  const { register, setValue, formState } = useFormContext<ProductFormInput>();
  const settings = useSettings().data;
  const [open, setOpen] = useState(false);
  const [name, description, slug, seoTitle, seoDescription, focusKeyword, tiers, indexable, merchant] = useWatch<
    ProductFormInput,
    ["name", "description", "slug", "seoTitle", "seoDescription", "focusKeyword", "tiers", "seoIndexable", "merchantEnabled"]
  >({ name: ["name", "description", "slug", "seoTitle", "seoDescription", "focusKeyword", "tiers", "seoIndexable", "merchantEnabled"] });

  const storeName = settings?.businessName || settings?.storeName || "Sua loja";
  const site = settings?.siteUrl || (typeof window === "undefined" ? "" : window.location.origin);
  const effectiveSlug = slug?.trim() || slugify(name ?? "") || "produto";
  const title = seoTitle?.trim() || `${name || "Nome do produto"} | ${storeName}`;
  const desc = (seoDescription?.trim() || description?.trim() || "").replace(/\s+/g, " ");
  const prices = (tiers ?? []).filter(t => Number(t.price) > 0 && Number(t.quantity) > 0);
  const minTier = prices.sort((a, b) => Number(a.price) - Number(b.price))[0];
  const keyword = plain(focusKeyword?.trim() ?? "");

  const checks: Check[] = [
    { ok: title.length >= 30 && title.length <= 60, text: `Título com 30–60 caracteres (agora ${title.length})` },
    { ok: desc.length >= 70 && desc.length <= 160, text: desc ? `Descrição com 70–160 caracteres (agora ${desc.length})` : "Escreva uma descrição", level: desc ? "warning" : "error" },
    { ok: imageCount > 0, text: "Pelo menos uma foto", level: "error" },
    { ok: imageCount > 0 && imagesWithoutAlt === 0, text: imagesWithoutAlt ? `${imagesWithoutAlt} foto(s) sem descrição` : "Fotos com descrição" },
    { ok: Boolean(keyword), text: "Palavra-chave principal definida", level: "info" },
    ...(keyword ? [{ ok: plain(title).includes(keyword) || plain(desc).includes(keyword), text: "Palavra-chave aparece no título ou na descrição" }] : []),
  ];
  const errorsCount = Object.keys(formState.errors).filter(key => ["slug", "seoTitle", "seoDescription", "gtin"].includes(key)).length;
  const done = checks.filter(check => check.ok).length;

  return (
    <section className="panel">
      <button type="button" className="panel-head panel-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open || errorsCount > 0}>
        <div className="text-left">
          <h2>
            <WithHelp k="product.seo">5. SEO e Google</WithHelp>
          </h2>
          <p>Como aparece na pesquisa do Google e no Google Shopping. Opcional — em branco usa o nome e a descrição.</p>
        </div>
        <span className={`tag ${done === checks.length ? "tag-accent" : ""}`}>
          {done}/{checks.length} ok
        </span>
      </button>
      {open || errorsCount > 0 ? (
        <div className="panel-body seo-grid">
          <div className="form-grid content-start">
            <label className="field full">
              <span>
                <WithHelp k="product.slug">Endereço (URL)</WithHelp>
              </span>
              <div className="slug-input">
                <small>/produto/</small>
                <input className={`input${formState.errors.slug ? " has-error" : ""}`} placeholder={slugify(name ?? "") || "nome-do-produto"} {...register("slug")} />
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setValue("slug", slugify(name ?? ""), { shouldDirty: true, shouldValidate: true })}>
                  Gerar do nome
                </button>
              </div>
              {formState.errors.slug ? <em className="field-error">{formState.errors.slug.message}</em> : <em>Em branco, é gerado a partir do nome.</em>}
            </label>
            <label className="field full">
              <span className="flex items-center justify-between">
                <WithHelp k="seo.title">Título no Google</WithHelp>
                <Counter value={seoTitle?.length ?? 0} ideal={[30, 60]} max={70} />
              </span>
              <input className={`input${formState.errors.seoTitle ? " has-error" : ""}`} placeholder={`${name || "Nome do produto"} | ${storeName}`} {...register("seoTitle")} />
              {formState.errors.seoTitle ? <em className="field-error">{formState.errors.seoTitle.message}</em> : null}
            </label>
            <label className="field full">
              <span className="flex items-center justify-between">
                <WithHelp k="seo.description">Descrição para o Google</WithHelp>
                <Counter value={seoDescription?.length ?? 0} ideal={[70, 160]} max={170} />
              </span>
              <textarea className={`min-h-[76px]${formState.errors.seoDescription ? " has-error" : ""}`} placeholder={description?.slice(0, 160) || "Para que serve, material, personalização e prazo."} {...register("seoDescription")} />
              {formState.errors.seoDescription ? <em className="field-error">{formState.errors.seoDescription.message}</em> : null}
            </label>
            <label className="field">
              <span>
                <WithHelp k="product.focusKeyword">Palavra-chave principal</WithHelp>
              </span>
              <input className="input" placeholder="ex.: sacola kraft personalizada" {...register("focusKeyword")} />
            </label>
            <label className="field">
              <span>
                <WithHelp k="product.relatedTerms">Termos relacionados</WithHelp>
              </span>
              <input className="input" placeholder="sacola de papel, sacola com logo" {...register("relatedTerms")} />
            </label>
            <label className="field">
              <span>
                <WithHelp k="product.brand">Marca</WithHelp>
              </span>
              <input className="input" placeholder={settings?.merchantBrandDefault || storeName} {...register("brand")} />
            </label>
            <label className="field">
              <span>
                <WithHelp k="product.gtin">GTIN / EAN</WithHelp>
              </span>
              <input className={`input${formState.errors.gtin ? " has-error" : ""}`} inputMode="numeric" placeholder="Opcional" {...register("gtin")} />
              {formState.errors.gtin ? <em className="field-error">{formState.errors.gtin.message}</em> : null}
            </label>
            <label className="field">
              <span>
                <WithHelp k="product.mpn">Código do fabricante (MPN)</WithHelp>
              </span>
              <input className="input" placeholder="Opcional" {...register("mpn")} />
            </label>
            <div className="field full [display:grid] gap-2">
              <label className="switch">
                <input type="checkbox" {...register("seoIndexable")} />
                <i />
                <WithHelp k="product.indexable">Aparecer no Google</WithHelp>
              </label>
              <label className="switch">
                <input type="checkbox" {...register("merchantEnabled")} />
                <i />
                <WithHelp k="product.merchant">Enviar ao Google Shopping (feed)</WithHelp>
              </label>
              {merchant ? (
                <p className="alert m-0 text-[12.5px]">
                  O Google exige que o preço do anúncio seja o preço real de compra. Vai no feed o menor lote
                  {minTier ? ` (${minTier.quantity} un. por ${Number(minTier.price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})` : ""}.
                </p>
              ) : null}
            </div>
          </div>
          <div className="[display:grid] content-start gap-4">
            <SerpPreview
              siteName={storeName}
              url={`${site.replace(/^https?:\/\//, "")} › produto › ${effectiveSlug}`}
              title={title}
              description={desc}
              favicon={settings?.faviconUrl}
              price={minTier ? `A partir de ${Number(minTier.price).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} · lote de ${minTier.quantity}` : undefined}
            />
            {!indexable ? <p className="alert alert-danger m-0 text-[12.5px]">Este produto pede ao Google para não aparecer na pesquisa.</p> : null}
            <CheckList checks={checks} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
