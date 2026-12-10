"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useProducts } from "@/hooks/use-catalog";
import { useAutoHideHeader, useBodyScrollLock } from "@/hooks/use-ui-effects";
import { brl, coverImage, minPrice, waLink } from "@/lib/catalog";
import { itemCount, useCartStore } from "@/store/cart.store";
import type { Settings } from "@/types/api";
import { IconCart, IconInstagram, IconSearch, IconWhatsapp } from "../icons";
import { productPath } from "@/lib/slug";

type SearchControl = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

/**
 * Header da loja (igual em todas as páginas).
 * Desktop: barra de busca. Celular: só o ícone, que abre a busca em modal.
 * No catálogo a busca filtra ao digitar; nas outras páginas, enviar leva ao catálogo com ?q=.
 */
export function SiteHeader({ settings, search, onHome }: { settings?: Settings; search?: SearchControl; onHome?: () => void }) {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState("");
  const [modal, setModal] = useState<"closed" | "open" | "closing">("closed");
  const cartCount = useCartStore(state => state.items.reduce((sum, item) => sum + itemCount(item), 0));
  const openCart = useCartStore(state => state.open);
  useAutoHideHeader(ref);

  const storeName = settings?.storeName ?? "Defsilk";
  const wa = settings ? waLink(settings.whatsapp, "Olá! Vim pelo catálogo e gostaria de tirar uma dúvida.") : undefined;
  const query = search ? search.value : localQuery;

  function runSearch(q: string) {
    if (search) {
      search.onChange(q);
      return search.onSubmit();
    }
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  }

  // Espera a animação de saída antes de desmontar o modal.
  const closeModal = useCallback(() => {
    setModal("closing");
    window.setTimeout(() => setModal("closed"), 240);
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (search) return search.onSubmit();
    runSearch(localQuery.trim());
  }

  return (
    <>
      <header className="site-header" ref={ref}>
        <div className="topstrip">
          <div className="wrap">
            <div className="topstrip-left">
              <a href={settings?.instagram || undefined} target="_blank" rel="noopener">
                <IconInstagram />
                Siga no Instagram
              </a>
              <span className="sep" />
              <a href={wa} target="_blank" rel="noopener">
                <IconWhatsapp />
                Dúvidas? WhatsApp
              </a>
            </div>
            <div className="topstrip-right">
              <span>Pedido mínimo 100 un. · Entrega em todo Brasil</span>
            </div>
          </div>
        </div>
        <div className="wrap mainbar">
          <Link
            className="logo"
            href="/"
            aria-label={`${storeName} — início`}
            onClick={event => {
              // Já na home (com filtro/busca só no estado): limpa tudo e volta ao topo em vez de não fazer nada.
              if (!onHome) return;
              event.preventDefault();
              onHome();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- logo estática com o tamanho definido no CSS original */}
            <img src="/logo.png" alt={storeName} />
          </Link>
          <form className="hsearch" role="search" onSubmit={handleSubmit}>
            <input
              name="q"
              type="search"
              placeholder="Buscar produtos..."
              autoComplete="off"
              aria-label="Buscar produtos"
              value={query}
              onChange={event => (search ? search.onChange(event.target.value) : setLocalQuery(event.target.value))}
            />
            <button type="submit" aria-label="Buscar">
              <IconSearch />
            </button>
          </form>
          <div className="hactions">
            <button type="button" className="hbtn hbtn-search" onClick={() => setModal("open")} aria-label="Buscar produtos">
              <IconSearch />
            </button>
            <a className="hbtn hide-sm" href={settings?.instagram || undefined} target="_blank" rel="noopener" aria-label="Instagram">
              <IconInstagram />
            </a>
            <a className="hbtn hide-sm" href={wa} target="_blank" rel="noopener" aria-label="WhatsApp">
              <IconWhatsapp />
            </a>
            <button type="button" className="hbtn" onClick={openCart} aria-label="Abrir carrinho">
              <IconCart />
              <span className={`badge-count${cartCount ? "" : " hidden"}`}>{cartCount}</span>
            </button>
          </div>
        </div>
      </header>
      {modal !== "closed" ? (
        <SearchModal
          initial={query}
          closing={modal === "closing"}
          onClose={closeModal}
          onSearch={q => {
            closeModal();
            runSearch(q);
          }}
        />
      ) : null}
    </>
  );
}

/** Busca em tela (celular): mostra os produtos que combinam enquanto digita. */
function SearchModal({
  initial,
  closing,
  onClose,
  onSearch,
}: {
  initial: string;
  closing: boolean;
  onClose: () => void;
  onSearch: (q: string) => void;
}) {
  const [q, setQ] = useState(initial);
  const inputRef = useRef<HTMLInputElement>(null);
  const products = useProducts();
  useBodyScrollLock(true);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const term = q.trim().toLowerCase();
  const hits = useMemo(
    () => (term ? (products.data ?? []).filter(p => `${p.name} ${p.dimension}`.toLowerCase().includes(term)) : []),
    [products.data, term],
  );

  return (
    <>
      <div className={`search-modal-overlay${closing ? " closing" : ""}`} onClick={onClose} />
      <div className={`search-modal${closing ? " closing" : ""}`} role="dialog" aria-modal="true" aria-label="Buscar produtos">
        <form
          role="search"
          onSubmit={event => {
            event.preventDefault();
            onSearch(q.trim());
          }}
        >
          <div className="field-wrap">
            <IconSearch />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              placeholder="O que você procura?"
              autoComplete="off"
              aria-label="Buscar produtos"
              value={q}
              onChange={event => setQ(event.target.value)}
            />
          </div>
          <button type="button" className="close-btn" onClick={onClose}>
            Cancelar
          </button>
        </form>
        {term ? (
          <div className="search-results">
            {hits.length ? (
              <>
                <h6>
                  {hits.length} {hits.length === 1 ? "produto" : "produtos"}
                </h6>
                {hits.slice(0, 6).map(p => (
                  <Link key={p.id} className="search-hit" href={productPath(p)} onClick={onClose}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
                    <img src={coverImage(p)} alt="" />
                    <div>
                      <strong>{p.name}</strong>
                      <small>{p.dimension || p.category?.name}</small>
                    </div>
                    <span className="hit-price">{brl(minPrice(p))}</span>
                  </Link>
                ))}
                {hits.length > 6 ? (
                  <button type="button" className="search-all" onClick={() => onSearch(q.trim())}>
                    Ver todos os {hits.length} resultados
                  </button>
                ) : null}
              </>
            ) : products.isPending ? (
              <div aria-busy="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <div className="search-hit" key={i}>
                    <div className="skeleton" style={{ width: 48, height: 48, flex: "none" }} />
                    <div style={{ display: "grid", gap: 6 }}>
                      <div className="skeleton" style={{ height: 13, width: "70%" }} />
                      <div className="skeleton" style={{ height: 10, width: "40%" }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="search-empty">Nenhum produto encontrado para “{q.trim()}”.</div>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}
