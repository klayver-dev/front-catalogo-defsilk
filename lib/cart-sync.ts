/* Confere o carrinho salvo no navegador com o catálogo atual (produto, quantidade, opções, preço e foto). */
import type { CartItem } from "@/store/cart.store";
import type { Product } from "@/types/api";
import { brl, coverImage } from "./catalog";

export type CartChange =
  | { type: "removed"; name: string; reason: "unavailable" | "qty" | "options" }
  | { type: "price"; name: string; from: number; to: number };

/**
 * Recalcula cada item com os dados atuais do produto.
 * - Produto excluído/oculto, quantidade ou opção que não existe mais → item sai do carrinho.
 * - Preço diferente → atualiza e avisa. Nome e foto → atualiza sem avisar.
 */
export function reconcileCart(items: CartItem[], products: Product[]) {
  const byId = new Map(products.map(product => [product.id, product]));
  const changes: CartChange[] = [];
  const next: CartItem[] = [];

  for (const item of items) {
    const product = byId.get(item.productId);
    if (!product || !product.active) {
      changes.push({ type: "removed", name: item.name, reason: "unavailable" });
      continue;
    }

    const tier = product.tiers.find(t => t.quantity === item.qty);
    if (!tier) {
      changes.push({ type: "removed", name: product.name, reason: "qty" });
      continue;
    }

    // Só grupos com opções entram na escolha (mesma regra da página do produto).
    const groups = product.groups.filter(group => group.options.length);
    const options = groups.map((group, i) =>
      item.optionIds
        ? group.options.find(option => option.id === item.optionIds?.[i])
        : group.options.find(option => option.label === item.options[i]),
    );
    if (options.length !== (item.optionIds ?? item.options).length || options.some(option => !option)) {
      changes.push({ type: "removed", name: product.name, reason: "options" });
      continue;
    }

    const price = tier.price + options.reduce((sum, option) => sum + (option?.extraPrice ?? 0), 0);
    if (Math.abs(price - item.price) > 0.001) changes.push({ type: "price", name: product.name, from: item.price, to: price });

    next.push({
      ...item,
      name: product.name,
      price,
      image: coverImage(product),
      options: options.map(option => option!.label),
      optionIds: options.map(option => option!.id),
    });
  }

  const changed = changes.length > 0 || next.some((item, i) => JSON.stringify(item) !== JSON.stringify(items[i]));
  return { items: next, changes, changed };
}

const REASONS = {
  unavailable: "não está mais disponível",
  qty: "não tem mais essa quantidade",
  options: "mudou as opções",
} as const;

/** Frase curta para o aviso ao visitante. */
export function describeChange(change: CartChange) {
  return change.type === "removed"
    ? `${change.name} ${REASONS[change.reason]} e saiu do carrinho.`
    : `${change.name}: preço atualizado de ${brl(change.from)} para ${brl(change.to)}.`;
}
