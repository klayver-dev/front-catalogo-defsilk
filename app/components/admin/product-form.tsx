"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormProvider, useForm, useWatch, type FieldErrors } from "react-hook-form";
import {
  productFormSchema,
  type ProductFormInput,
  type ProductFormOutput,
} from "@/app/schemas/product-form.schema";
import { useAdminCategories, useAdminProduct, useSaveProduct } from "@/hooks/use-admin";
import { ApiError, errorMessage } from "@/lib/api";
import { toast } from "react-toastify";
import type { AdminCategory, Product, ProductPayload } from "@/types/api";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { IconClose, IconEye } from "../icons";
import { ProductMediaFields, type FormImage, type FormVideo } from "./product-media-fields";
import { ProductPreview } from "./product-preview";
import { GroupsFields, TiersFields } from "./product-pricing-fields";
import { ProductSeoFields } from "./product-seo-fields";
import { WithHelp } from "../help";
import { productPath } from "@/lib/slug";

const EMPTY_SEO = {
  slug: "",
  seoTitle: "",
  seoDescription: "",
  focusKeyword: "",
  relatedTerms: "",
  brand: "",
  gtin: "",
  mpn: "",
  seoIndexable: true,
  merchantEnabled: false,
};

const NEW_PRODUCT: Omit<ProductFormInput, "categoryId"> = {
  name: "",
  dimension: "",
  leadTime: "7 a 10 dias úteis",
  description: "",
  active: true,
  tiers: [100, 250, 500, 1000].map(quantity => ({ quantity, price: Number.NaN })),
  groups: [
    { name: "Papel", options: [{ label: "Papel couchê 250g", extraPrice: 0 }] },
    { name: "Acabamento", options: [{ label: "Verniz total frente", extraPrice: 0 }] },
  ],
  ...EMPTY_SEO,
};

function toFormValues(product: Product): ProductFormInput {
  return {
    name: product.name,
    categoryId: product.categoryId,
    dimension: product.dimension,
    leadTime: product.leadTime,
    description: product.description,
    active: product.active,
    tiers: product.tiers.map(({ quantity, price }) => ({ quantity, price })),
    groups: product.groups.map(group => ({
      name: group.name,
      options: group.options.map(({ label, extraPrice }) => ({ label, extraPrice })),
    })),
    slug: product.slug ?? "",
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    focusKeyword: product.focusKeyword ?? "",
    relatedTerms: product.relatedTerms ?? "",
    brand: product.brand ?? "",
    gtin: product.gtin ?? "",
    mpn: product.mpn ?? "",
    seoIndexable: product.seoIndexable ?? true,
    merchantEnabled: product.merchantEnabled ?? false,
  };
}

/** Primeira mensagem de erro do formulário (o protótipo avisava com toast). */
function firstError(errors: FieldErrors<ProductFormInput>): string {
  const order = ["name", "categoryId", "tiers", "dimension", "leadTime", "description", "slug", "seoTitle", "seoDescription", "gtin"] as const;
  for (const key of order) {
    const error = errors[key] as { message?: string; root?: { message?: string } } | undefined;
    const message = error?.message ?? error?.root?.message;
    if (message) return message;
  }
  return "Revise os campos do produto";
}

type ModalProps = { productId: string | null; onClose: () => void };

/** Modal de cadastro/edição: carrega os dados necessários e monta o formulário. */
export function ProductFormModal({ productId, onClose }: ModalProps) {
  const categories = useAdminCategories();
  const product = useAdminProduct(productId);
  useBodyScrollLock(true);

  const loading = categories.isPending || (productId !== null && product.isPending);
  const error = categories.error ?? (productId ? product.error : null);
  const notFound = error instanceof ApiError && error.status === 404;

  useEffect(() => {
    if (notFound) {
      toast.error("Produto não encontrado");
      onClose();
    }
  }, [notFound, onClose]);

  const title = productId ? "Editar produto" : "Novo produto";

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title}>
      {loading || error || !categories.data ? (
        <div className="modal">
          <div className="modal-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <IconClose />
            </button>
          </div>
          <div className="modal-state">
            {loading ? (
              <span className="loader-status" role="status"><span className="loader-orb" aria-hidden="true" />Abrindo o produto</span>
            ) : (
              <div>
                {errorMessage(error, "Não foi possível carregar o produto.")}
                <br />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={() => {
                    void categories.refetch();
                    if (productId) void product.refetch();
                  }}
                >
                  Tentar novamente
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <ProductForm key={product.data?.id ?? "novo"} product={product.data ?? null} categories={categories.data} onClose={onClose} />
      )}
    </div>
  );
}

type FormProps = { product: Product | null; categories: AdminCategory[]; onClose: () => void };

function ProductForm({ product, categories, onClose }: FormProps) {
  const save = useSaveProduct(product?.id ?? null);

  const form = useForm<ProductFormInput, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? toFormValues(product) : { ...NEW_PRODUCT, categoryId: categories[0]?.id ?? "" },
  });
  const { register, handleSubmit, setError, formState } = form;

  const [images, setImages] = useState<FormImage[]>(() =>
    (product?.images ?? []).map(image => ({ kind: "existing", id: image.id, url: image.url, alt: image.alt ?? "" })),
  );
  const [video, setVideo] = useState<FormVideo | null>(() =>
    !product?.video
      ? null
      : product.video.type === "url"
        ? { kind: "url", url: product.video.url }
        : { kind: "existing", url: product.video.url, name: product.video.name },
  );

  // Libera as prévias locais (blob:) ao sair da página.
  const mediaRef = useRef({ images, video });
  useEffect(() => {
    mediaRef.current = { images, video };
  }, [images, video]);
  useEffect(
    () => () => {
      const { images: currentImages, video: currentVideo } = mediaRef.current;
      currentImages.forEach(image => image.kind === "new" && URL.revokeObjectURL(image.url));
      if (currentVideo?.kind === "new") URL.revokeObjectURL(currentVideo.url);
    },
    [],
  );

  const active = useWatch({ control: form.control, name: "active" });
  const pending = save.isPending;
  const uploading = images.some(image => image.kind === "new") || video?.kind === "new";
  const [initialMedia] = useState({ images, video });
  const dirty = formState.isDirty || images !== initialMedia.images || video !== initialMedia.video;

  // Fechar pede confirmação se houver alterações; durante o envio não fecha.
  const requestClose = useCallback(() => {
    if (pending) return;
    if (dirty && !confirm("Descartar as alterações deste produto?")) return;
    onClose();
  }, [pending, dirty, onClose]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestClose]);

  const onValid = async (values: ProductFormOutput) => {
    const files: File[] = [];
    const imageRefs: ProductPayload["images"] = images.map(image => {
      const alt = image.alt.trim();
      if (image.kind === "existing") return { source: "existing", id: image.id, alt };
      files.push(image.file);
      return { source: "upload", index: files.length - 1, alt };
    });

    const videoRef: ProductPayload["video"] =
      video === null
        ? null
        : video.kind === "url"
          ? { type: "url", url: video.url }
          : { type: "file", source: video.kind === "new" ? "upload" : "existing" };

    try {
      await save.mutateAsync({
        payload: { ...values, images: imageRefs, video: videoRef },
        images: files,
        video: video?.kind === "new" ? video.file : undefined,
      });
      toast.success(product ? "Produto atualizado" : "Produto cadastrado");
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        const issue = error.issues[0];
        if (issue?.path === "name") setError("name", { message: issue.message });
        if (error.code === "SLUG_TAKEN" || issue?.path === "slug") setError("slug", { message: issue?.message ?? error.message });
      }
      toast.error(errorMessage(error, "Não foi possível salvar o produto"));
    }
  };

  const onInvalid = (errors: FieldErrors<ProductFormInput>) => toast.warning(firstError(errors));

  return (
    <FormProvider {...form}>
      <form className="modal" onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
        <div className="modal-head">
          <h2>{product ? "Editar produto" : "Novo produto"}</h2>
          <div className="head-actions">
            {product ? (
              <a className="btn btn-outline btn-sm" href={productPath(product)} target="_blank">
                <IconEye />
                <span className="btn-label">Ver no catálogo</span>
              </a>
            ) : null}
            <button type="button" className="icon-btn" onClick={requestClose} aria-label="Fechar" disabled={pending}>
              <IconClose />
            </button>
          </div>
        </div>

        <div className="modal-body">
          {!categories.length ? (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              Crie uma categoria antes de cadastrar produtos. <Link href="/painel/categorias">Ir para categorias</Link>
            </div>
          ) : null}

          <div className="form-layout">
            <div>
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <h2>1. Informações básicas</h2>
                    <p>O que aparece no card do catálogo.</p>
                  </div>
                </div>
                <div className="panel-body form-grid">
                  <label className="field full">
                    <span>Nome do produto *</span>
                    <input
                      className={`input${formState.errors.name ? " has-error" : ""}`}
                      placeholder="Ex.: Tag Colar + Par"
                      {...register("name")}
                    />
                    {formState.errors.name ? <em className="field-error">{formState.errors.name.message}</em> : null}
                  </label>
                  <label className="field">
                    <span>Categoria</span>
                    <select className={formState.errors.categoryId ? "has-error" : ""} {...register("categoryId")}>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Dimensão</span>
                    <input className="input" placeholder="Ex.: 8,8 x 4,8cm" {...register("dimension")} />
                  </label>
                  <label className="field">
                    <span>
                      <WithHelp k="product.leadTime">Prazo de produção</WithHelp>
                    </span>
                    <input className="input" placeholder="Ex.: 7 a 10 dias úteis" {...register("leadTime")} />
                  </label>
                  <div className="field">
                    <span>
                      <WithHelp k="product.visible">Visível no catálogo</WithHelp>
                    </span>
                    <label className="switch" style={{ height: 42 }}>
                      <input type="checkbox" {...register("active")} />
                      <i />
                      <span>{active ? "Sim" : "Não"}</span>
                    </label>
                  </div>
                  <label className="field full">
                    <span>Descrição</span>
                    <textarea placeholder="Detalhes do material, como enviar a arte, etc." {...register("description")} />
                  </label>
                </div>
              </section>

              <ProductMediaFields images={images} onImagesChange={setImages} video={video} onVideoChange={setVideo} disabled={pending} />
              <TiersFields />
              <GroupsFields />
              <ProductSeoFields imageCount={images.length} imagesWithoutAlt={images.filter(image => !image.alt.trim()).length} />
            </div>

            <ProductPreview cover={images[0]?.url} hasVideo={Boolean(video)} />
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={requestClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-accent" disabled={pending || !categories.length}>
            {pending ? (uploading ? "Enviando arquivos..." : "Salvando...") : "Salvar produto"}
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
