"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useAutoHideHeader } from "@/hooks/use-ui-effects";
import { waLink } from "@/lib/catalog";
import { useCartStore } from "@/store/cart.store";
import type { Settings } from "@/types/api";
import { IconCart, IconInstagram, IconSearch, IconWhatsapp } from "../icons";
import { ThemeToggle } from "../theme-toggle";

type SearchControl = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

/**
 * Header da loja (igual em todas as páginas).
 * No catálogo a busca filtra ao digitar; nas outras páginas, enviar leva ao catálogo com ?q=.
 */
export function SiteHeader({ settings, search }: { settings?: Settings; search?: SearchControl }) {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const [localQuery, setLocalQuery] = useState("");
  const cartCount = useCartStore(state => state.items.length);
  const openCart = useCartStore(state => state.open);
  useAutoHideHeader(ref);

  const storeName = settings?.storeName ?? "Déf Silk";
  const wa = settings ? waLink(settings.whatsapp, "Olá! Vim pelo catálogo e gostaria de tirar uma dúvida.") : undefined;
  const query = search ? search.value : localQuery;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (search) return search.onSubmit();
    const q = localQuery.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}` : "/");
  }

  return (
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
        <Link className="logo" href="/" aria-label={`${storeName} — início`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática com o tamanho definido no CSS original */}
          <img src="/logo.jpg" alt={storeName} />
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
          <ThemeToggle />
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
  );
}
