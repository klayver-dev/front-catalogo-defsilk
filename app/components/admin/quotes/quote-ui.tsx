"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import { STATUS, formatQuoteNumber, publicQuoteUrl } from "@/lib/quote";
import type { QuoteStatus } from "@/types/api";

/** Texto da confirmação de exclusão; avisa quando o cliente já tem o link. */
export function DeleteQuoteMessage({ number, client, published }: { number: number; client?: string; published: boolean }) {
  return (
    <>
      O orçamento <b>{formatQuoteNumber(number)}</b>
      {client ? (
        <>
          {" "}
          de <b>{client}</b>
        </>
      ) : null}{" "}
      será apagado definitivamente, com todas as versões e o histórico.
      {published ? " O link enviado ao cliente deixa de funcionar." : ""}
    </>
  );
}

export function StatusBadge({ status }: { status: QuoteStatus }) {
  const { label, tone } = STATUS[status];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12px] font-bold ${tone}`}>{label}</span>;
}

export async function copyQuoteLink(token: string) {
  try {
    await navigator.clipboard.writeText(publicQuoteUrl(token));
    toast.success("Link copiado");
  } catch {
    toast.error("Não foi possível copiar. Selecione o link e copie manualmente.");
  }
}

export type MenuItem = { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean; hidden?: boolean };

/** Menu "⋯" das ações secundárias de uma linha. Fecha ao clicar fora ou com Esc. */
export function RowMenu({ items, label = "Mais ações" }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  // Perto do fim da tela (ex.: última linha no celular, acima da barra de abas) o menu abre para cima.
  const [up, setUp] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const visible = items.filter(item => !item.hidden);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => !ref.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!visible.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="btn btn-outline btn-sm w-[34px] px-0!"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={event => {
          setUp(window.innerHeight - event.currentTarget.getBoundingClientRect().bottom < 300);
          setOpen(o => !o);
        }}
      >
        <span className="text-[18px] leading-none">⋯</span>
      </button>
      {open ? (
        <div
          role="menu"
          className={`absolute right-0 ${up ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]"} z-30 [display:grid] min-w-[210px] gap-0.5 rounded-[12px] border border-(--line) bg-(--surface-3) p-1.5 shadow-(--shadow)`}
        >
          {visible.map(item => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onClick();
              }}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] border-0 bg-transparent px-2.5 py-2 text-left text-[13.5px] font-semibold hover:bg-white/5 [&_svg]:size-4 [&_svg]:flex-none ${
                item.danger ? "text-(--danger)" : "text-(--text)"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
