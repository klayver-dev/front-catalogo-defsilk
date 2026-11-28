"use client";

import { useEffect } from "react";
import { useToastStore } from "@/store/toast.store";

/** Aviso flutuante (.toast do protótipo), some após 2,2 s. */
export function Toast() {
  const { message, visible, id, hide } = useToastStore();

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(hide, 2200);
    return () => clearTimeout(timer);
  }, [visible, id, hide]);

  return (
    <div className={`toast${visible ? " show" : ""}`} role="status" aria-live="polite">
      <i />
      {message}
    </div>
  );
}
