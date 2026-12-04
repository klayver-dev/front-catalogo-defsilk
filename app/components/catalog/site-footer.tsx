"use client";

import Link from "next/link";
import { useCategories } from "@/hooks/use-catalog";
import { waLink } from "@/lib/catalog";
import { useCartStore } from "@/store/cart.store";
import type { Settings } from "@/types/api";
import { IconBadge, IconBrush, IconInstagram, IconTruck, IconWhatsapp } from "../icons";

/**
 * Rodapé da loja. `onSelectCategory` existe só no catálogo (troca sem recarregar);
 * nas outras páginas os links levam a /?cat=.
 */
export function SiteFooter({ settings, onSelectCategory }: { settings?: Settings; onSelectCategory?: (id: string) => void }) {
  const categories = useCategories();
  const openCart = useCartStore(state => state.open);
  const storeName = settings?.storeName ?? "Defsilk";
  const wa = settings ? waLink(settings.whatsapp, "Olá! Vim pelo catálogo e gostaria de tirar uma dúvida.") : undefined;
  const cats = (categories.data ?? []).slice(0, 5);

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="footer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
          <img src="/logo.png" alt={storeName} />
          <p>Embalagens, tags e cartões personalizados com a identidade da sua marca.</p>
          <div className="footer-social">
            <a href={settings?.instagram || undefined} target="_blank" rel="noopener" aria-label="Instagram">
              <IconInstagram />
            </a>
            <a href={wa} target="_blank" rel="noopener" aria-label="WhatsApp">
              <IconWhatsapp />
            </a>
          </div>
        </div>

        {categories.isPending ? (
          <div className="footer-col" aria-busy="true">
            <h5>Categorias</h5>
            <ul>
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i}>
                  <div className="skeleton dark" style={{ height: 12, width: `${50 + ((i * 19) % 40)}%` }} />
                </li>
              ))}
            </ul>
          </div>
        ) : cats.length ? (
          <div className="footer-col">
            <h5>Categorias</h5>
            <ul>
              {cats.map(cat => (
                <li key={cat.id}>
                  {onSelectCategory ? (
                    <button type="button" onClick={() => onSelectCategory(cat.id)}>
                      {cat.name}
                    </button>
                  ) : (
                    <Link href={`/?cat=${encodeURIComponent(cat.id)}`}>{cat.name}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="footer-col">
          <h5>Atendimento</h5>
          <ul>
            <li>
              <a href={wa} target="_blank" rel="noopener">
                Fale no WhatsApp
              </a>
            </li>
            <li>
              <a href={settings?.instagram || undefined} target="_blank" rel="noopener">
                Instagram
              </a>
            </li>
            <li>
              <button type="button" onClick={openCart}>
                Meu carrinho
              </button>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h5>Como funciona</h5>
          <ul>
            <li className="info">
              <IconBadge />
              Pedido mínimo de 100 unidades
            </li>
            <li className="info">
              <IconBrush />
              Arte personalizada com a sua marca
            </li>
            <li className="info">
              <IconTruck />
              Entrega para todo o Brasil
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <span>© {new Date().getFullYear()} {storeName}. Todos os direitos reservados.</span>
        </div>
      </div>
    </footer>
  );
}
