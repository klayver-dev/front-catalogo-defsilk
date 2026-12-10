/** Mesmo formato de endereço que a API usa: sem acentos, minúsculas, palavras separadas por hífen. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** Compara textos ignorando acentos e maiúsculas (para checar a palavra-chave). */
export function plain(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Link público do produto: usa o endereço amigável quando existir. */
export function productPath(product: { id: string; slug?: string | null }): string {
  return `/produto/${product.slug || product.id}`;
}
