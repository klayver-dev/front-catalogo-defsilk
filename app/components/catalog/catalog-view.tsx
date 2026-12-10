"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCategories, useProducts, useSettings } from "@/hooks/use-catalog";
import { errorMessage } from "@/lib/api";
import { waLink } from "@/lib/catalog";
import { track } from "@/lib/tracker";
import { CartDrawer } from "./cart-drawer";
import { CategoryDrawerButton, CategorySidebar, type CategoryCount } from "./category-nav";
import { HeroBanners } from "./hero-banners";
import { ProductCard, ProductCardSkeleton } from "./product-card";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { WhatsappFab } from "./whatsapp-fab";
import { productPath } from "@/lib/slug";

const ALL = "all";

/** Página inicial do catálogo (index.html do protótipo). */
export function CatalogView() {
  const params = useSearchParams();
  const [current, setCurrent] = useState(params.get("cat") || ALL);
  const [query, setQuery] = useState((params.get("q") || "").trim());

  const settings = useSettings();
  const categories = useCategories();
  const products = useProducts();

  // Pesquisa: registra o termo depois que a pessoa para de digitar (mostra o que os clientes procuram).
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const timer = window.setTimeout(() => track("SEARCH", { term }), 1200);
    return () => window.clearTimeout(timer);
  }, [query]);

  const visible = useMemo(() => products.data ?? [], [products.data]);

  const catsWithCount: CategoryCount[] = useMemo(
    () => [
      { id: ALL, name: "Todos os produtos", n: visible.length },
      ...(categories.data ?? [])
        .map(cat => ({ id: cat.id, name: cat.name, n: visible.filter(p => p.categoryId === cat.id).length }))
        .filter(cat => cat.n > 0),
    ],
    [categories.data, visible],
  );

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return visible.filter(p => `${p.name} ${p.dimension}`.toLowerCase().includes(q));
    if (current !== ALL) return visible.filter(p => p.categoryId === current);
    return visible;
  }, [visible, query, current]);

  const currentCat = categories.data?.find(cat => cat.id === current);
  const title = query.trim() ? `Resultados para “${query.trim()}”` : (currentCat?.name ?? "Todos os produtos");

  function selectCat(id: string) {
    setCurrent(id);
    setQuery("");
    window.history.replaceState(null, "", id === ALL ? "/" : `/?cat=${encodeURIComponent(id)}`);
    const section = document.querySelector<HTMLElement>(".catalog");
    if (section && window.scrollY > section.offsetTop) {
      window.scrollTo({ top: section.offsetTop - 10, behavior: "smooth" });
    }
  }

  function goHome() {
    setCurrent(ALL);
    setQuery("");
    window.history.replaceState(null, "", "/");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const s = settings.data;
  const wa = s ? waLink(s.whatsapp, "Olá! Vim pelo catálogo e gostaria de tirar uma dúvida.") : undefined;
  const loading = products.isPending || categories.isPending;
  const failed = products.isError || categories.isError;

  return (
    <>
      <SiteHeader
        settings={s}
        onHome={goHome}
        search={{
          value: query,
          onChange: setQuery,
          onSubmit: () => document.getElementById("grid")?.scrollIntoView({ behavior: "smooth", block: "start" }),
        }}
      />

      <HeroBanners settings={s} />

      <main className="container">
        <div className="catalog">
          <CategorySidebar categories={catsWithCount} current={current} onSelect={selectCat} loading={loading} />
          <section>
            <div className="section-head">
              {loading && !query.trim() ? <div className="skeleton" style={{ height: 24, width: 200 }} /> : <h2>{title}</h2>}
              {!loading && !failed ? (
                <span>
                  ({list.length} {list.length === 1 ? "produto" : "produtos"})
                </span>
              ) : null}
              <CategoryDrawerButton categories={catsWithCount} current={current} onSelect={selectCat} />
            </div>
            <div className="grid" id="grid">
              {loading ? (
                Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)
              ) : failed ? (
                <div className="empty" style={{ gridColumn: "1/-1" }}>
                  {errorMessage(products.error ?? categories.error, "Não foi possível carregar o catálogo.")}
                  <br />
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      void products.refetch();
                      void categories.refetch();
                    }}
                  >
                    Tentar novamente
                  </button>
                </div>
              ) : list.length ? (
                list.map(product => <ProductCard key={product.id} product={product} href={productPath(product)} />)
              ) : (
                <div className="empty" style={{ gridColumn: "1/-1" }}>
                  Nenhum produto encontrado.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter settings={s} onSelectCategory={selectCat} />
      <WhatsappFab href={wa} />
      <CartDrawer whatsapp={s?.whatsapp} />
    </>
  );
}
