import { create } from "zustand";

type ToastState = {
  message: string;
  visible: boolean;
  id: number;
  show: (message: string) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>()(set => ({
  message: "",
  visible: false,
  id: 0,
  show: message => set(state => ({ message, visible: true, id: state.id + 1 })),
  hide: () => set({ visible: false }),
}));

/** Atalho para disparar o aviso de qualquer lugar (mesmo comportamento do toast() original). */
export const toast = (message: string) => useToastStore.getState().show(message);
