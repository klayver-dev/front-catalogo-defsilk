"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useProduct, useProducts, useSettings } from "@/hooks/use-catalog";
import { ApiError, errorMessage } from "@/lib/api";
import { brl, calcPrice, MAX_PHOTOS, placeholderImg, waLink } from "@/lib/catalog";
import { setPageProduct, track } from "@/lib/tracker";
import { productPath } from "@/lib/slug";
import { useCartStore } from "@/store/cart.store";
import { toast } from "react-toastify";
import type { Product, ProductGroup } from "@/types/api";
import { IconBack, IconCart, IconEye, IconWhatsapp } from "../icons";
import { CartDrawer } from "./cart-drawer";
import { ProductCard } from "./product-card";
import { ProductGallery } from "./product-gallery";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { WhatsappFab } from "./whatsapp-fab";

/** Página do produto (produto.html do protótipo). */
export function ProductView() {
  const { id } = useParams<{ id: string }>();
  const settings = useSettings();
  const product = useProduct(id);
  const s = settings.data;

  useEffect(() => {
    if (product.data && s) document.title = `${product.data.name} — ${s.storeName}`;
  }, [product.data, s]);

  // Visualização do produto: registrada aqui porque o endereço usa o slug e o rastreador precisa do id.
  const loadedId = product.data?.id;
  const loadedName = product.data?.name;
  useEffect(() => {
    if (!loadedId || !loadedName) return;
    setPageProduct({ id: loadedId, name: loadedName });
    if (new URLSearchParams(window.location.search).get("painel") !== "1") track("PRODUCT_VIEW", { productId: loadedId });
    return () => setPageProduct(null);
  }, [loadedId, loadedName]);

  const notFound = product.error instanceof ApiError && product.error.status === 404;
  const cat = product.data?.category;
  const backHref = cat ? `/?cat=${cat.id}` : "/";

  return (
    <>
      <SiteHeader settings={s} />
      <nav className="crumbs">
        {product.data ? (
          <>
            <Link className="back" href={backHref}>
              <IconBack />
              Voltar
            </Link>
            <span className="trail">
              <Link href={backHref}>{cat?.name}</Link> / {product.data.name}
            </span>
          </>
        ) : null}
      </nav>
      <main className="product-wrap">
        {product.isPending ? (
          <ProductSkeleton />
        ) : product.data ? (
          <ProductDetails key={product.data.id} product={product.data} whatsapp={s?.whatsapp} />
        ) : (
          <div className="empty" style={{ margin: "40px 16px" }}>
            {notFound ? "Produto não encontrado." : errorMessage(product.error, "Não foi possível carregar o produto.")}{" "}
            <Link href="/" style={{ color: "var(--accent-text)", fontWeight: 700 }}>
              Ver catálogo
            </Link>
          </div>
        )}
      </main>
      <SiteFooter settings={s} />
      <WhatsappFab href={s ? waLink(s.whatsapp, "Olá! Vim pelo catálogo.") : undefined} onProduct />
      <CartDrawer whatsapp={s?.whatsapp} />
    </>
  );
}

function GroupField({ group, value, onChange }: { group: ProductGroup; value: string; onChange: (id: string) => void }) {
  if (!group.options.length) return null;

  if (group.options.length === 1) {
    return (
      <div className="opt">
        <span className="label">{group.name}</span>
        <div className="fixed-opt">{group.options[0].label}</div>
      </div>
    );
  }

  return (
    <div className="opt">
      <label htmlFor={`g_${group.id}`}>{group.name}</label>
      <div className="select">
        <select id={`g_${group.id}`} value={value} onChange={event => onChange(event.target.value)}>
          {group.options.map(option => (
            <option key={option.id} value={option.id}>
              {option.label}
              {option.extraPrice ? ` (+ ${brl(option.extraPrice)})` : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function ProductDetails({ product: p, whatsapp }: { product: Product; whatsapp?: string }) {
  const addToCart = useCartStore(state => state.add);
  const products = useProducts();
  const [tierIdx, setTierIdx] = useState(0);
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries(p.groups.filter(g => g.options[0]).map(g => [g.id, g.options[0].id])),
  );
  const [expanded, setExpanded] = useState(false);

  const photos = (p.images.length ? p.images.map(image => image.url) : [placeholderImg(p.name)]).slice(0, MAX_PHOTOS);
  const result = calcPrice(p, tierIdx, chosen);
  const selectedLabels = p.groups
    .map(g => (g.options.find(o => o.id === chosen[g.id]) ?? g.options[0])?.label)
    .filter((label): label is string => Boolean(label));
  const selectedIds = p.groups.filter(g => g.options.length).map(g => (g.options.find(o => o.id === chosen[g.id]) ?? g.options[0]).id);

  const related = useMemo(
    () => (products.data ?? []).filter(x => x.categoryId === p.categoryId && x.id !== p.id).slice(0, 4),
    [products.data, p.categoryId, p.id],
  );

  const waHref = whatsapp
    ? waLink(
        whatsapp,
        `Olá! Tenho interesse neste produto:\n\n*${p.name}* — ${result.qty} un.\n${selectedLabels.join(" | ")}\nValor: ${brl(result.price)}`,
      )
    : undefined;

  function handleAdd() {
    addToCart({ productId: p.id, name: p.name, qty: result.qty, price: result.price, options: selectedLabels, optionIds: selectedIds, image: photos[0] });
    toast.success("Adicionado ao carrinho");
    track("ADD_TO_CART", { productId: p.id });
  }

  return (
    <>
      <article className="product">
        <div className="product-main">
          <ProductGallery name={p.name} photos={photos} video={p.video} />
          <div className="product-info">
            <span className="cat-tag">{p.category.name}</span>
            <h1>{p.name}</h1>
            {p.groups.map(group => (
              <GroupField
                key={group.id}
                group={group}
                value={chosen[group.id] ?? ""}
                onChange={optionId => setChosen(current => ({ ...current, [group.id]: optionId }))}
              />
            ))}
            {p.tiers.length ? (
              <div className="opt">
                <span className="label">Quantidade</span>
                <div className="qty-pills">
                  {p.tiers.map((tier, i) => (
                    <button type="button" key={tier.id} className={`pill${i === tierIdx ? " active" : ""}`} onClick={() => setTierIdx(i)}>
                      {tier.quantity} un.
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <div className="buybar">
          <div>
            <div className="big">{brl(result.price)}</div>
            <small>{result.qty ? `${result.qty} un. · ${brl(result.price / result.qty)}/un.` : ""}</small>
          </div>
          <div className="actions">
            <a className="btn btn-outline" href={waHref} target="_blank" rel="noopener" aria-label="Pedir pelo WhatsApp">
              <IconWhatsapp />
              <span className="btn-label">WhatsApp</span>
            </a>
            <button type="button" className="btn btn-black" onClick={handleAdd}>
              <IconCart />
              Adicionar
            </button>
          </div>
        </div>
        <dl className="details">
          <div>
            <dt>Dimensão</dt>
            <dd>{p.dimension || "—"}</dd>
          </div>
          <div>
            <dt>Prazo de produção</dt>
            <dd>{p.leadTime || "—"}</dd>
          </div>
          {p.description ? (
            <div className="full">
              <dt>Descrição</dt>
              <dd className={`desc${expanded ? "" : " clamp"}`}>{p.description}</dd>
              <button type="button" className="link-more" onClick={() => setExpanded(value => !value)}>
                <IconEye width={16} height={16} />
                <span>{expanded ? "Ver menos" : "Ver mais"}</span>
              </button>
            </div>
          ) : null}
        </dl>
      </article>
      {related.length ? (
        <section className="related">
          <div className="section-head">
            <h2>Você também pode gostar</h2>
          </div>
          <div className="grid">
            {related.map(item => (
              <ProductCard key={item.id} product={item} href={productPath(item)} compact />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function ProductSkeleton() {
  return (
    <article className="product" aria-busy="true">
      <div className="product-main">
        <div className="skeleton" style={{ aspectRatio: "1/1", borderRadius: "var(--radius)" }} />
        <div className="product-info" style={{ display: "grid", gap: 14, alignContent: "start" }}>
          <div className="skeleton" style={{ height: 22, width: 120, borderRadius: 999 }} />
          <div className="skeleton" style={{ height: 30, width: "70%" }} />
          <div className="skeleton" style={{ height: 46, maxWidth: 360 }} />
          <div className="skeleton" style={{ height: 46, maxWidth: 360 }} />
          <div className="skeleton" style={{ height: 44, width: 260, borderRadius: 999 }} />
        </div>
      </div>
    </article>
  );
}
