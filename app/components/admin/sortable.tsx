"use client";

import { useState } from "react";

export type SortDir = "asc" | "desc";
export type SortState<K extends string> = { key: K; dir: SortDir };

/** Ordenação de tabela estilo DataTables: clicar na coluna ordena; clicar de novo inverte. */
export function useSort<K extends string>(initial: SortState<K>) {
  const [sort, setSort] = useState(initial);
  const toggle = (key: K) => setSort(s => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  return { sort, setSort, toggle };
}

const collator = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });

/** Devolve uma cópia ordenada; textos comparados em português (acentos e números naturais). */
export function sortList<T, K extends string>(list: T[], sort: SortState<K>, accessors: Record<K, (item: T) => string | number>) {
  const get = accessors[sort.key];
  const factor = sort.dir === "asc" ? 1 : -1;
  return [...list].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    const diff = typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y));
    return diff * factor;
  });
}

type ThProps<K extends string> = {
  label: string;
  sortKey: K;
  sort: SortState<K>;
  onSort: (key: K) => void;
  className?: string;
};

/** Cabeçalho clicável com as setinhas ▲▼ (a ativa fica acesa). */
export function SortableTh<K extends string>({ label, sortKey, sort, onSort, className }: ThProps<K>) {
  const active = sort.key === sortKey;
  return (
    <th className={className} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="group inline-flex cursor-pointer select-none items-center gap-2 border-0 bg-transparent p-0 hover:text-(--text)!"
        title={`Ordenar por ${label.toLowerCase()}`}
      >
        {label}
        <span className="flex flex-col gap-[2px] leading-none" aria-hidden="true">
          <Caret up lit={active && sort.dir === "asc"} />
          <Caret lit={active && sort.dir === "desc"} />
        </span>
      </button>
    </th>
  );
}

function Caret({ up, lit }: { up?: boolean; lit: boolean }) {
  return (
    <svg
      viewBox="0 0 8 5"
      className={`h-[5px] w-2 transition-opacity ${up ? "" : "rotate-180"} ${lit ? "opacity-100 text-(--text)" : "opacity-30 group-hover:opacity-50"}`}
    >
      <path d="M4 0 8 5H0z" fill="currentColor" />
    </svg>
  );
}

type SelectProps<K extends string> = {
  options: { key: K; label: string }[];
  sort: SortState<K>;
  onChange: (sort: SortState<K>) => void;
};

/** No celular a tabela vira lista (sem cabeçalho): a ordenação vai para este seletor. */
export function SortSelect<K extends string>({ options, sort, onChange }: SelectProps<K>) {
  return (
    <select
      className="min-[721px]:hidden"
      aria-label="Ordenar por"
      value={`${sort.key}:${sort.dir}`}
      onChange={e => {
        const [key, dir] = e.target.value.split(":") as [K, SortDir];
        onChange({ key, dir });
      }}
    >
      {options.flatMap(o => [
        <option key={`${o.key}:asc`} value={`${o.key}:asc`}>
          {o.label} ↑
        </option>,
        <option key={`${o.key}:desc`} value={`${o.key}:desc`}>
          {o.label} ↓
        </option>,
      ])}
    </select>
  );
}
