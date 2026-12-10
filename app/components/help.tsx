"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { HELP, type HelpEntry, type HelpKey } from "@/lib/help-texts";
import { IconClose, IconExternal, IconInfo } from "./icons";

/* Ajuda contextual (i) — componente único para o sistema inteiro.
   - Passar o mouse / focar com o teclado: mostra a explicação curta (tooltip).
   - Clicar / tocar: fixa o balão e mostra também os detalhes e o link (popover).
   Os textos ficam centralizados em lib/help-texts.ts. */

type Props = {
  /** Chave do texto em lib/help-texts.ts (preferível: mantém tudo num lugar só). */
  k?: HelpKey;
  /** Texto avulso, para casos pontuais. */
  title?: string;
  text?: ReactNode;
  className?: string;
};

type Pos = { top: number; left: number; place: "top" | "bottom"; arrow: number };

export function Help({ k, title, text, className = "" }: Props) {
  const entry: HelpEntry | undefined = k ? HELP[k] : undefined;
  const heading = title ?? entry?.title;
  const short = text ?? entry?.text;
  const more = entry?.more;
  const link = entry?.link;

  const id = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"closed" | "hover" | "pinned">("closed");
  const [pos, setPos] = useState<Pos | null>(null);
  const [dark, setDark] = useState(true);
  const hoverTimer = useRef<number | undefined>(undefined);
  // Modo atual para o timer do hover (não rebaixa um balão já fixado por clique).
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const place = useCallback(() => {
    const btn = btnRef.current;
    const pop = popRef.current;
    if (!btn || !pop) return;
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    const margin = 8;
    const below = r.bottom + margin + h <= window.innerHeight || r.top - margin - h < 0;
    const center = r.left + r.width / 2;
    const left = Math.min(Math.max(margin, center - w / 2), window.innerWidth - w - margin);
    setPos({ top: below ? r.bottom + margin : r.top - margin - h, left, place: below ? "bottom" : "top", arrow: center - left });
  }, []);

  useLayoutEffect(() => {
    if (mode !== "closed") place();
  }, [mode, place]);

  useEffect(() => {
    if (mode === "closed") return;
    const close = () => setMode("closed");
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        btnRef.current?.focus();
      }
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!popRef.current?.contains(target) && !btnRef.current?.contains(target)) close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [mode]);

  if (!short) return null;

  const open = (next: "hover" | "pinned") => {
    setDark(Boolean(btnRef.current?.closest(".theme-dark")));
    setPos(null);
    setMode(next);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={`help-btn ${mode === "pinned" ? "is-on" : ""} ${className}`}
        aria-label={heading ? `Ajuda: ${heading}` : "Ajuda"}
        aria-expanded={mode === "pinned"}
        aria-describedby={mode !== "closed" ? id : undefined}
        onClick={event => {
          event.preventDefault();
          event.stopPropagation();
          window.clearTimeout(hoverTimer.current);
          if (mode === "pinned") setMode("closed");
          else open("pinned");
        }}
        onPointerEnter={event => {
          if (event.pointerType !== "mouse" || mode === "pinned") return;
          window.clearTimeout(hoverTimer.current);
          hoverTimer.current = window.setTimeout(() => {
            if (modeRef.current === "closed") open("hover");
          }, 120);
        }}
        onPointerLeave={event => {
          if (event.pointerType !== "mouse") return;
          window.clearTimeout(hoverTimer.current);
          setMode(current => (current === "hover" ? "closed" : current));
        }}
        onFocus={event => {
          if (event.target.matches(":focus-visible") && mode === "closed") open("hover");
        }}
        onBlur={() => setMode(current => (current === "hover" ? "closed" : current))}
      >
        <IconInfo />
      </button>
      {mode !== "closed"
        ? createPortal(
            <div
              ref={popRef}
              id={id}
              role={mode === "pinned" ? "dialog" : "tooltip"}
              aria-label={heading}
              className={`help-pop ${dark ? "is-dark" : "is-light"} ${mode === "pinned" ? "is-pinned" : ""} place-${pos?.place ?? "bottom"}`}
              style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, ["--arrow" as string]: `${pos?.arrow ?? 0}px` }}
            >
              {heading ? (
                <div className="help-pop-head">
                  <b>{heading}</b>
                  {mode === "pinned" ? (
                    <button type="button" className="help-pop-close" onClick={() => setMode("closed")} aria-label="Fechar ajuda">
                      <IconClose />
                    </button>
                  ) : null}
                </div>
              ) : null}
              <div className="help-pop-text">{short}</div>
              {mode === "pinned" && more ? <div className="help-pop-more">{more}</div> : null}
              {mode === "pinned" && link ? (
                <a className="help-pop-link" href={link.href} target="_blank" rel="noreferrer">
                  {link.label} <IconExternal />
                </a>
              ) : null}
              {mode === "hover" && (more || link) ? <small className="help-pop-hint">Clique no (i) para ver mais</small> : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

/** Título com o (i) ao lado — atalho para cabeçalhos de painel e rótulos de campo. */
export function WithHelp({ children, k, text, title }: { children: ReactNode; k?: HelpKey; text?: ReactNode; title?: string }) {
  return (
    <span className="with-help">
      {children}
      <Help k={k} text={text} title={title} />
    </span>
  );
}
