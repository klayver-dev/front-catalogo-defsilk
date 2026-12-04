import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartItem = {
  key: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  options: string[];
  /** Id da opção escolhida em cada grupo (mesma ordem de `options`). Itens antigos não têm o campo. */
  optionIds?: string[];
  image: string;
  /** Quantos lotes iguais (ex.: 2 × 100 un.). Itens salvos antes do contador não têm o campo. */
  count?: number;
};

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  add: (item: Omit<CartItem, "key" | "count">) => void;
  setCount: (key: string, count: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  /** Substitui os itens (usado ao conferir o carrinho com o catálogo atual). */
  replaceItems: (items: CartItem[]) => void;
  open: () => void;
  close: () => void;
};

/** Carrinho do visitante (client-side, salvo no navegador como no protótipo). */
export const useCartStore = create<CartState>()(
  persist(
    set => ({
      items: [],
      isOpen: false,
      add: item =>
        set(state => {
          // Mesmo produto, quantidade e opções: soma um lote na linha existente.
          const same = state.items.find(
            i => i.productId === item.productId && i.qty === item.qty && i.options.join("|") === item.options.join("|"),
          );
          if (same) return { items: state.items.map(i => (i === same ? { ...i, count: itemCount(i) + 1 } : i)) };
          return { items: [...state.items, { ...item, count: 1, key: crypto.randomUUID() }] };
        }),
      setCount: (key, count) =>
        set(state => ({ items: state.items.map(i => (i.key === key ? { ...i, count: Math.max(1, Math.min(99, count)) } : i)) })),
      remove: key => set(state => ({ items: state.items.filter(item => item.key !== key) })),
      clear: () => set({ items: [] }),
      replaceItems: items => set({ items }),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
    }),
    {
      name: "defsilk:cart:v2",
      // No servidor `window` não existe: a função lança e o persist fica desativado até o navegador.
      storage: createJSONStorage(() => window.localStorage),
      partialize: state => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);

export const itemCount = (item: CartItem) => item.count ?? 1;
export const itemTotal = (item: CartItem) => item.price * itemCount(item);
export const cartTotal = (items: CartItem[]) => items.reduce((sum, item) => sum + itemTotal(item), 0);
