"use client";

import { useEffect, useState } from "react";

/* Carregamento com "esqueleto" do conteúdo que vai aparecer: a pessoa já enxerga o formato da tela,
   com brilho suave passando, barra de progresso no topo e uma frase do que está acontecendo. */

function useRotatingText(messages: string[], every = 1800) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (messages.length < 2) return;
    const id = window.setInterval(() => setIndex(current => (current + 1) % messages.length), every);
    return () => window.clearInterval(id);
  }, [messages.length, every]);
  return messages[index];
}

function Status({ messages }: { messages: string[] }) {
  const text = useRotatingText(messages);
  return (
    <div className="loader-status" role="status" aria-live="polite">
      <span className="loader-orb" aria-hidden="true" />
      <span key={text} className="loader-text">
        {text}
      </span>
    </div>
  );
}

const Sk = ({ className = "", style }: { className?: string; style?: React.CSSProperties }) => (
  <div className={`skeleton ${className}`} style={style} aria-hidden="true" />
);

type Variant = "dashboard" | "list" | "detail" | "form" | "chat";

/** Carregamento dentro de uma página do painel. */
export function PageLoader({ label, variant = "list" }: { label: string; variant?: Variant }) {
  return (
    <div className="page-loader" aria-busy="true">
      <div className="loader-bar" aria-hidden="true" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="[display:grid] gap-2">
          <Sk className="h-7 w-48" />
          <Sk className="h-4 w-72 max-w-[70vw]" />
        </div>
        <Sk className="h-10 w-56 rounded-full!" />
      </div>

      {variant === "dashboard" ? (
        <>
          <div className="loader-kpis">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="[display:grid] gap-2 p-4">
                <Sk className="h-3 w-24" />
                <Sk className="h-7 w-16" />
                <Sk className="h-3 w-28" />
              </div>
            ))}
          </div>
          <div className="analytics-grid">
            <div className="panel loader-panel span-2">
              <Sk className="h-4 w-40" />
              {[90, 64, 38, 22].map(w => (
                <Sk key={w} className="h-2.5" style={{ width: `${w}%` }} />
              ))}
            </div>
            <div className="panel loader-panel span-2">
              <Sk className="h-4 w-40" />
              <div className="flex h-36 items-end gap-1">
                {[40, 65, 30, 80, 55, 90, 45, 70, 35, 60, 85, 50].map((h, i) => (
                  <Sk key={i} className="flex-1 rounded-b-none!" style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />
                ))}
              </div>
            </div>
          </div>
        </>
      ) : variant === "chat" ? (
        <div className="loader-chat">
          <div className="panel loader-panel">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Sk className="size-10 rounded-full!" />
                <div className="[display:grid] flex-1 gap-1.5">
                  <Sk className="h-3 w-3/5" />
                  <Sk className="h-2.5 w-4/5" />
                </div>
              </div>
            ))}
          </div>
          <div className="panel loader-panel">
            {[55, 40, 62, 35, 48].map((w, i) => (
              <Sk key={i} className={`h-10 ${i % 2 ? "ml-auto" : ""}`} style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      ) : variant === "form" || variant === "detail" ? (
        <div className={variant === "detail" ? "form-layout" : ""}>
          <div className="[display:grid] gap-4">
            {[3, 2].map((rows, i) => (
              <div key={i} className="panel loader-panel">
                <Sk className="h-4 w-36" />
                <div className="form-grid">
                  {Array.from({ length: rows * 2 }, (_, j) => (
                    <div key={j} className="[display:grid] gap-2">
                      <Sk className="h-3 w-24" />
                      <Sk className="h-11" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {variant === "detail" ? (
            <div className="panel loader-panel">
              <Sk className="h-4 w-28" />
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex gap-3">
                  <Sk className="size-3 rounded-full!" />
                  <div className="[display:grid] flex-1 gap-1.5">
                    <Sk className="h-3 w-2/5" />
                    <Sk className="h-2.5 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="panel loader-panel">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-3" style={{ opacity: 1 - i * 0.12 }}>
              <Sk className="size-12" />
              <div className="[display:grid] flex-1 gap-1.5">
                <Sk className="h-3.5 w-2/5" />
                <Sk className="h-2.5 w-1/4" />
              </div>
              <Sk className="h-8 w-20 rounded-full!" />
            </div>
          ))}
        </div>
      )}

      <Status messages={[label, "Organizando as informações", "Quase pronto"]} />
    </div>
  );
}

/** Abertura do painel (enquanto confere a sessão): o próprio painel "se monta" em esqueleto. */
export function BootLoader() {
  return (
    <div className="boot theme-dark" aria-busy="true">
      <div className="loader-bar" aria-hidden="true" />
      <aside className="boot-side" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
        <img src="/logo.png" alt="" className="boot-logo" />
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-3 py-2.5" style={{ opacity: 1 - i * 0.09 }}>
            <Sk className="size-5 rounded-[6px]!" />
            <Sk className="h-3 flex-1" style={{ maxWidth: `${60 + ((i * 17) % 35)}%` }} />
          </div>
        ))}
      </aside>
      <div className="boot-main">
        <div className="boot-mobilebar" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo estática */}
          <img src="/logo.png" alt="" className="boot-logo" />
        </div>
        <div className="boot-content">
          <div className="[display:grid] gap-2">
            <Sk className="h-7 w-52" />
            <Sk className="h-4 w-80 max-w-[70vw]" />
          </div>
          <div className="loader-kpis">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="[display:grid] gap-2 p-4">
                <Sk className="h-3 w-20" />
                <Sk className="h-7 w-14" />
              </div>
            ))}
          </div>
          <div className="panel loader-panel">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-3" style={{ opacity: 1 - i * 0.15 }}>
                <Sk className="size-11" />
                <div className="[display:grid] flex-1 gap-1.5">
                  <Sk className="h-3.5 w-2/5" />
                  <Sk className="h-2.5 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Status messages={["Conferindo sua sessão", "Preparando o painel", "Carregando seus dados"]} />
      </div>
    </div>
  );
}
