"use client";

import { useState } from "react";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { IconChevronRight, IconClose, IconMenu } from "../icons";

export type CategoryCount = { id: string; name: string; n: number };

type Props = {
  categories: CategoryCount[];
  current: string;
  onSelect: (id: string) => void;
};

function CatButton({ cat, active, onSelect, withChevron = false }: { cat: CategoryCount; active: boolean; onSelect: (id: string) => void; withChevron?: boolean }) {
  return (
    <button type="button" className={`cat-item${active ? " active" : ""}`} onClick={() => onSelect(cat.id)}>
      <span>{cat.name}</span>
      {withChevron ? (
        <span className="go">
          <span className="count">{cat.n}</span>
          <IconChevronRight />
        </span>
      ) : (
        <span className="count">{cat.n}</span>
      )}
    </button>
  );
}

/** Menu lateral de categorias (desktop). */
export function CategorySidebar({ categories, current, onSelect, loading = false }: Props & { loading?: boolean }) {
  return (
    <aside className="sidebar">
      <h6>Categorias</h6>
      <ul className="cat-list">
        {loading
          ? Array.from({ length: 7 }, (_, i) => (
              <li key={i} className="cat-skeleton">
                <div className="skeleton" style={{ height: 14, width: `${55 + ((i * 17) % 35)}%` }} />
                <div className="skeleton" style={{ height: 18, width: 26, borderRadius: 999 }} />
              </li>
            ))
          : categories.map(cat => (
              <li key={cat.id}>
                <CatButton cat={cat} active={cat.id === current} onSelect={onSelect} />
              </li>
            ))}
      </ul>
    </aside>
  );
}

/** Celular: botão "Categorias" ao lado do título que abre a gaveta pela esquerda. */
export function CategoryDrawerButton({ categories, current, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  useBodyScrollLock(open);

  const select = (id: string) => {
    setOpen(false);
    onSelect(id);
  };

  return (
    <>
      <button type="button" className="cat-open" onClick={() => setOpen(true)} aria-expanded={open}>
        <IconMenu />
        Categorias
      </button>

      <div className={`cat-overlay${open ? " open" : ""}`} onClick={() => setOpen(false)} />
      <nav className={`cat-drawer${open ? " open" : ""}`} aria-label="Categorias" aria-hidden={!open} inert={!open}>
        <div className="cat-drawer-head">
          <h3>Categorias</h3>
          <button type="button" onClick={() => setOpen(false)} aria-label="Fechar">
            <IconClose />
          </button>
        </div>
        <div className="cat-drawer-body">
          {categories.map(cat => (
            <CatButton key={cat.id} cat={cat} active={cat.id === current} onSelect={select} withChevron />
          ))}
        </div>
      </nav>
    </>
  );
}
