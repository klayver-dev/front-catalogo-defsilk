"use client";

import { useEffect, useState } from "react";
import { useAdminProducts } from "@/hooks/use-admin";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { errorMessage } from "@/lib/api";
import { coverImage } from "@/lib/catalog";
import { centsToBrl } from "@/lib/quote";
import type { Product } from "@/types/api";
import { IconBack, IconClose, IconPlus, IconSearch } from "../../icons";

/** Item escolhido no catálogo: vira uma linha do orçamento (preço por lote, em centavos). */
export type PickedProduct = {
  productId: string;
  name: string;
  description: string;
  unitLabel: string;
  imageUrl: string | null;
  unitPriceCents: number;
};

const toCents = (reais: number) => Math.round(reais * 100);

function Configure({ product, onBack, onAdd }: { product: Product; onBack: () => void; onAdd: (item: PickedProduct) => void }) {
  const [tierId, setTierId] = useState(product.tiers[0]?.id ?? "");
  const [chosen, setChosen] = useState<Record<string, string>>(() =>
    Object.fromEntries(product.groups.filter(g => g.options.length).map(g => [g.id, g.options[0].id])),
  );
  const tier = product.tiers.find(t => t.id === tierId) ?? product.tiers[0];
  const options = product.groups
    .map(group => ({ group, option: group.options.find(o => o.id === chosen[group.id]) }))
    .filter((entry): entry is { group: Product["groups"][number]; option: Product["groups"][number]["options"][number] } => Boolean(entry.option));
  const priceCents = toCents(tier?.price ?? 0) + options.reduce((sum, { option }) => sum + toCents(option.extraPrice), 0);

  function add() {
    if (!tier) return;
    const details = [product.dimension, ...options.map(({ group, option }) => `${group.name}: ${option.label}`)];
    onAdd({
      productId: product.id,
      name: product.name,
      description: details.filter(Boolean).join(" · "),
      unitLabel: `Lote c/ ${tier.quantity} un.`,
      imageUrl: product.images[0]?.url ?? null,
      unitPriceCents: priceCents,
    });
  }

  return (
    <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-4">
      <button type="button" className="btn btn-ghost btn-sm w-fit" onClick={onBack}>
        <IconBack />
        Voltar à lista
      </button>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
        <img src={coverImage(product)} alt="" className="size-16 rounded-[12px] object-cover" />
        <div className="min-w-0">
          <strong className="block text-[16px]">{product.name}</strong>
          <small className="text-(--muted)">
            {product.category.name}
            {product.dimension ? ` · ${product.dimension}` : ""}
          </small>
        </div>
      </div>
      {product.tiers.length ? (
        <fieldset className="m-0 [display:grid] grid-cols-[minmax(0,1fr)] gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-[13px] font-bold">Quantidade por lote</legend>
          <div className="[display:grid] grid-cols-2 gap-2 sm:grid-cols-3">
            {product.tiers.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTierId(t.id)}
                aria-pressed={t.id === tier?.id}
                className={`cursor-pointer rounded-[10px] border bg-(--surface) px-3 py-2.5 text-left text-(--text) ${
                  t.id === tier?.id ? "border-(--accent) shadow-[0_0_0_3px_var(--accent-soft)]" : "border-(--line) hover:border-(--strong-line)"
                }`}
              >
                <strong className="block text-[14px]">{t.quantity} un.</strong>
                <small className="text-(--muted)">{centsToBrl(toCents(t.price))}</small>
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <p className="alert alert-danger m-0">Este produto não tem preço cadastrado.</p>
      )}
      {product.groups
        .filter(group => group.options.length > 1)
        .map(group => (
          <label key={group.id} className="field">
            <span>{group.name}</span>
            <select value={chosen[group.id]} onChange={e => setChosen(c => ({ ...c, [group.id]: e.target.value }))}>
              {group.options.map(option => (
                <option key={option.id} value={option.id}>
                  {option.label}
                  {option.extraPrice ? ` (+ ${centsToBrl(toCents(option.extraPrice))})` : ""}
                </option>
              ))}
            </select>
          </label>
        ))}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] bg-(--surface) p-3">
        <div>
          <small className="block text-(--muted)">Preço do lote (editável no orçamento)</small>
          <strong className="text-[20px]">{centsToBrl(priceCents)}</strong>
        </div>
        <button type="button" className="btn btn-accent" onClick={add} disabled={!tier}>
          <IconPlus />
          Adicionar ao orçamento
        </button>
      </div>
    </div>
  );
}

/** Modal de busca de produtos do catálogo (inclui ocultos: o orçamento é interno). */
export function ProductPicker({ onPick, onClose }: { onPick: (item: PickedProduct) => void; onClose: () => void }) {
  useBodyScrollLock(true);
  const products = useAdminProducts();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const term = q.trim().toLowerCase();
  const list = (products.data ?? []).filter(
    p => !term || `${p.name} ${p.dimension} ${p.category.name}`.toLowerCase().includes(term),
  );

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Adicionar produto" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal w-[min(640px,100%)]!">
        <div className="modal-head">
          <div>
            <h2>Adicionar produto</h2>
            <p className="modal-sub">Escolha no catálogo; o preço fica guardado no orçamento.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <IconClose />
          </button>
        </div>
        <div className="modal-body">
          {selected ? (
            <Configure product={selected} onBack={() => setSelected(null)} onAdd={onPick} />
          ) : (
            <div className="[display:grid] grid-cols-[minmax(0,1fr)] gap-3">
              <label className="search max-w-none!">
                <IconSearch />
                <input type="search" placeholder="Buscar produto..." value={q} onChange={e => setQ(e.target.value)} autoFocus />
              </label>
              {products.isPending ? (
                Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-16" />)
              ) : products.isError ? (
                <div className="empty">
                  {errorMessage(products.error, "Não foi possível carregar os produtos.")}
                  <br />
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void products.refetch()}>
                    Tentar novamente
                  </button>
                </div>
              ) : list.length ? (
                <ul className="m-0 [display:grid] grid-cols-[minmax(0,1fr)] list-none gap-1 p-0">
                  {list.map(product => {
                    const prices = product.tiers.map(t => toCents(t.price));
                    const priceLabel = prices.length ? `a partir de ${centsToBrl(Math.min(...prices))}` : "sem preço";
                    return (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(product)}
                          className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] border-0 bg-transparent p-2 text-left text-(--text) hover:bg-(--surface)"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do Blob */}
                          <img src={coverImage(product)} alt="" className="size-12 flex-none rounded-[10px] object-cover" />
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-[14px]">{product.name}</strong>
                            <small className="block text-(--muted)">
                              {product.category.name}
                              {product.active ? "" : " · oculto no catálogo"}
                            </small>
                            {/* No celular o preço desce para baixo do nome, senão o nome some */}
                            <small className="block text-[13px] font-bold text-(--accent-text) sm:hidden">{priceLabel}</small>
                          </span>
                          <span className="whitespace-nowrap text-[13px] font-bold text-(--accent-text) max-sm:hidden">{priceLabel}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="empty">Nenhum produto encontrado.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
