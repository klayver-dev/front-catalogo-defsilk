"use client";

type Props = {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
  /** Nome dos itens no plural, ex.: "produtos". */
  label?: string;
};

/** Páginas visíveis: primeira, última e vizinhas da atual, com "…" entre os saltos. */
function visiblePages(page: number, pages: number): (number | "gap")[] {
  const set = new Set([1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i && n - sorted[i - 1] > 1 ? (["gap", n] as const) : [n]));
}

export function Pagination({ page, pageSize, total, onChange, label = "registros" }: Props) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav className="pager" aria-label="Paginação">
      <span>
        {from}–{to} de {total} {label}
      </span>
      <div className="pager-buttons">
        <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Página anterior">
          ‹
        </button>
        {visiblePages(page, pages).map((item, i) =>
          item === "gap" ? (
            <button type="button" key={`gap-${i}`} disabled aria-hidden="true">
              …
            </button>
          ) : (
            <button
              type="button"
              key={item}
              className={item === page ? "active" : ""}
              onClick={() => onChange(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </button>
          ),
        )}
        <button type="button" onClick={() => onChange(page + 1)} disabled={page === pages} aria-label="Próxima página">
          ›
        </button>
      </div>
    </nav>
  );
}
