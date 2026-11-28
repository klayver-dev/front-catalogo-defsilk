"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm, useWatch, type FieldErrors } from "react-hook-form";
import {
  productFormSchema,
  type ProductFormInput,
  type ProductFormOutput,
} from "@/app/schemas/product-form.schema";
import { useAdminCategories, useAdminProduct, useSaveProduct } from "@/hooks/use-admin";
import { ApiError, errorMessage } from "@/lib/api";
import { toast } from "@/store/toast.store";
import type { AdminCategory, Product, ProductPayload } from "@/types/api";
import { IconBack, IconEye } from "../icons";
import { ProductMediaFields, type FormImage, type FormVideo } from "./product-media-fields";
import { ProductPreview } from "./product-preview";
import { GroupsFields, TiersFields } from "./product-pricing-fields";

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
  };
}

/** Primeira mensagem de erro do formulário (o protótipo avisava com toast). */
function firstError(errors: FieldErrors<ProductFormInput>): string {
  const order = ["name", "categoryId", "tiers", "dimension", "leadTime", "description"] as const;
  for (const key of order) {
    const error = errors[key] as { message?: string; root?: { message?: string } } | undefined;
    const message = error?.message ?? error?.root?.message;
    if (message) return message;
  }
  return "Revise os campos do produto";
}

/** Página de cadastro/edição: carrega os dados necessários antes de montar o formulário. */
export function ProductFormPage({ productId }: { productId: string | null }) {
  const categories = useAdminCategories();
  const product = useAdminProduct(productId);
  const router = useRouter();

  const loading = categories.isPending || (productId !== null && product.isPending);
  const error = categories.error ?? (productId ? product.error : null);

  useEffect(() => {
    if (error instanceof ApiError && error.status === 404) {
      toast("Produto não encontrado");
      router.replace("/admin");
    }
  }, [error, router]);

  if (loading) return <div className="admin-loading">Carregando...</div>;

  if (error || !categories.data) {
    return (
      <div className="empty">
        {errorMessage(error, "Não foi possível carregar o produto.")}
        <br />
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            void categories.refetch();
            if (productId) void product.refetch();
          }}
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  return <ProductForm key={product.data?.updatedAt ?? "novo"} product={product.data ?? null} categories={categories.data} />;
}

function ProductForm({ product, categories }: { product: Product | null; categories: AdminCategory[] }) {
  const router = useRouter();
  const save = useSaveProduct(product?.id ?? null);

  const form = useForm<ProductFormInput, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: product ? toFormValues(product) : { ...NEW_PRODUCT, categoryId: categories[0]?.id ?? "" },
  });
  const { register, handleSubmit, setError, formState } = form;

  const [images, setImages] = useState<FormImage[]>(() =>
    (product?.images ?? []).map(image => ({ kind: "existing", id: image.id, url: image.url })),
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

  const onValid = async (values: ProductFormOutput) => {
    const files: File[] = [];
    const imageRefs: ProductPayload["images"] = images.map(image => {
      if (image.kind === "existing") return { source: "existing", id: image.id };
      files.push(image.file);
      return { source: "upload", index: files.length - 1 };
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
      toast(product ? "Produto atualizado" : "Produto cadastrado");
      router.push("/admin");
    } catch (error) {
      if (error instanceof ApiError) {
        const issue = error.issues[0];
        if (issue?.path === "name") setError("name", { message: issue.message });
      }
      toast(errorMessage(error, "Não foi possível salvar o produto"));
    }
  };

  const onInvalid = (errors: FieldErrors<ProductFormInput>) => toast(firstError(errors));

  return (
    <FormProvider {...form}>
      <div className="admin-top">
        <div>
          <Link className="back" href="/admin">
            <IconBack />
            Produtos
          </Link>
          <h1>{product ? "Editar produto" : "Novo produto"}</h1>
        </div>
        {product ? (
          <a className="btn btn-outline btn-sm" href={`/produto/${product.id}`} target="_blank">
            <IconEye />
            Ver no catálogo
          </a>
        ) : null}
      </div>

      {!categories.length ? (
        <div className="alert alert-danger" style={{ marginBottom: 16 }}>
          Crie uma categoria antes de cadastrar produtos. <Link href="/admin/categorias">Ir para categorias</Link>
        </div>
      ) : null}

      <form className="form-layout" onSubmit={handleSubmit(onValid, onInvalid)} noValidate>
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
                <span>Prazo de produção</span>
                <input className="input" placeholder="Ex.: 7 a 10 dias úteis" {...register("leadTime")} />
              </label>
              <div className="field">
                <span>Visível no catálogo</span>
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

          <div className="savebar">
            <Link className="btn btn-ghost" href="/admin" aria-disabled={pending} onClick={e => pending && e.preventDefault()}>
              Cancelar
            </Link>
            <button type="submit" className="btn btn-green" disabled={pending || !categories.length}>
              {pending ? (uploading ? "Enviando arquivos..." : "Salvando...") : "Salvar produto"}
            </button>
          </div>
        </div>

        <ProductPreview cover={images[0]?.url} hasVideo={Boolean(video)} />
      </form>
    </FormProvider>
  );
}

/** Rota de edição: lê o id da URL no cliente. */
export function EditProductRoute() {
  const { id } = useParams<{ id: string }>();
  return <ProductFormPage productId={id} />;
}
