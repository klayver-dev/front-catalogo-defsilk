import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartItem = {
  key: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  options: string[];
  image: string;
};

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  add: (item: Omit<CartItem, "key">) => void;
  remove: (key: string) => void;
  clear: () => void;
  open: () => void;
  close: () => void;
};

/** Carrinho do visitante (client-side, salvo no navegador como no protótipo). */
export const useCartStore = create<CartState>()(
  persist(
    set => ({
      items: [],
      isOpen: false,
      add: item => set(state => ({ items: [...state.items, { ...item, key: crypto.randomUUID() }] })),
      remove: key => set(state => ({ items: state.items.filter(item => item.key !== key) })),
      clear: () => set({ items: [] }),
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

export const cartTotal = (items: CartItem[]) => items.reduce((sum, item) => sum + item.price, 0);
