"use client";

import { useEffect, useRef, useState } from "react";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { IconChevronRight, IconClose, IconGrid } from "../icons";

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
export function CategorySidebar({ categories, current, onSelect }: Props) {
  return (
    <aside className="sidebar">
      <h6>Categorias</h6>
      <ul className="cat-list">
        {categories.map(cat => (
          <li key={cat.id}>
            <CatButton cat={cat} active={cat.id === current} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </aside>
  );
}

/** Celular: botão que abre a gaveta com todas as categorias + fila que rola com dica visual. */
export function CategoryBar({ categories, current, onSelect }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  useBodyScrollLock(sheetOpen);

  const updateFade = () => {
    const track = trackRef.current;
    if (track) setAtEnd(track.scrollLeft + track.clientWidth >= track.scrollWidth - 8);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const active = track.querySelector<HTMLElement>(".active");
    if (active) track.scrollLeft = Math.max(0, active.offsetLeft - 8);
    updateFade();
    window.addEventListener("resize", updateFade);
    return () => window.removeEventListener("resize", updateFade);
  }, [categories, current]);

  const select = (id: string) => {
    setSheetOpen(false);
    onSelect(id);
  };

  return (
    <>
      <div className="catbar">
        <button type="button" className="catbar-all" onClick={() => setSheetOpen(true)}>
          <IconGrid />
          Categorias
        </button>
        <div className={`catbar-scroll${atEnd ? " at-end" : ""}`}>
          <div className="catbar-track" ref={trackRef} onScroll={updateFade}>
            {categories.map(cat => (
              <CatButton key={cat.id} cat={cat} active={cat.id === current} onSelect={select} />
            ))}
          </div>
          <div className="catbar-fade">
            <button
              type="button"
              aria-label="Ver mais categorias"
              onClick={() => trackRef.current?.scrollBy({ left: trackRef.current.clientWidth * 0.7 })}
            >
              <IconChevronRight />
            </button>
          </div>
        </div>
      </div>

      <div className={`sheet-overlay${sheetOpen ? " open" : ""}`} onClick={() => setSheetOpen(false)} />
      <div className={`sheet${sheetOpen ? " open" : ""}`} role="dialog" aria-label="Categorias" aria-hidden={!sheetOpen}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h3>Categorias</h3>
          <button type="button" className="icon-btn" onClick={() => setSheetOpen(false)} aria-label="Fechar">
            <IconClose />
          </button>
        </div>
        <div className="sheet-body">
          {categories.map(cat => (
            <CatButton key={cat.id} cat={cat} active={cat.id === current} onSelect={select} withChevron />
          ))}
        </div>
      </div>
    </>
  );
}
