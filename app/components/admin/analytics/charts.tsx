"use client";

import { useState, type ReactNode } from "react";
import { WEEKDAYS, WEEKDAYS_LONG, fmtInt } from "@/lib/analytics";

/* Gráficos simples em HTML/CSS: uma série, uma cor (verde da marca), dica ao passar o dedo/mouse. */

type Tip = { x: number; y: number; content: ReactNode } | null;

function Tooltip({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div
      role="status"
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-[10px] border border-(--line) bg-(--surface-3) px-2.5 py-1.5 text-[12px] shadow-(--shadow)"
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.content}
    </div>
  );
}

/** Barras verticais (dias ou horas). `highlight` destaca a barra de pico. */
export function BarChart({
  data,
  label,
  tipLabel,
  height = 160,
  tickEvery = 1,
  highlight,
}: {
  data: { key: string; value: number }[];
  label: (key: string, index: number) => string;
  tipLabel: (key: string, value: number) => ReactNode;
  height?: number;
  tickEvery?: number;
  highlight?: number;
}) {
  const [tip, setTip] = useState<Tip>(null);
  const max = Math.max(1, ...data.map(item => item.value));
  const gridSteps = [1, 0.5];

  return (
    <div className="relative" onMouseLeave={() => setTip(null)}>
      <div className="relative" style={{ height }}>
        {gridSteps.map(step => (
          <div key={step} className="absolute inset-x-0 border-t border-dashed border-(--line)" style={{ bottom: `${step * 100}%` }}>
            <span className="absolute -top-[9px] right-0 bg-(--surface) pl-1 text-[10.5px] text-(--muted)">{fmtInt(Math.round(max * step))}</span>
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 border-t border-(--line)" />
        <div className="absolute inset-0 flex items-end gap-[2px] pr-7">
          {data.map((item, index) => {
            const h = (item.value / max) * 100;
            const peak = highlight === index;
            return (
              <button
                key={item.key}
                type="button"
                aria-label={`${label(item.key, index)}: ${item.value}`}
                className="group relative flex h-full min-w-0 flex-1 cursor-default items-end border-0 bg-transparent p-0"
                onMouseEnter={event => {
                  const box = event.currentTarget;
                  setTip({ x: box.offsetLeft + box.offsetWidth / 2, y: height - (h / 100) * height, content: tipLabel(item.key, item.value) });
                }}
                onFocus={event => {
                  const box = event.currentTarget;
                  setTip({ x: box.offsetLeft + box.offsetWidth / 2, y: height - (h / 100) * height, content: tipLabel(item.key, item.value) });
                }}
                onBlur={() => setTip(null)}
              >
                <span
                  className={`block w-full rounded-t-[4px] transition-[height,background] duration-500 ease-out ${
                    peak ? "bg-(--accent-text)" : "bg-(--accent) opacity-70 group-hover:opacity-100"
                  }`}
                  style={{ height: `${Math.max(item.value ? 3 : 0, h)}%` }}
                />
              </button>
            );
          })}
        </div>
        <Tooltip tip={tip} />
      </div>
      <div className="mt-1.5 flex gap-[2px] pr-7 text-[10.5px] text-(--muted)">
        {data.map((item, index) => (
          <span key={item.key} className="min-w-0 flex-1 overflow-visible text-center whitespace-nowrap">
            {index % tickEvery === 0 ? label(item.key, index) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Mapa de calor dia da semana × hora (verde: mais claro = menos, mais forte = mais visitantes). */
export function Heatmap({ matrix }: { matrix: number[][] }) {
  const [tip, setTip] = useState<Tip>(null);
  const max = Math.max(1, ...matrix.flat());
  // Começa na segunda-feira, como o calendário comercial.
  const order = [1, 2, 3, 4, 5, 6, 0];

  return (
    <div className="relative overflow-x-auto" onMouseLeave={() => setTip(null)}>
      <div className="relative min-w-[560px]">
        <div className="[display:grid] grid-cols-[34px_repeat(24,minmax(0,1fr))] gap-[3px]">
          {order.map(dow => (
            <div key={dow} className="contents">
              <span className="self-center text-[11px] font-semibold text-(--muted)">{WEEKDAYS[dow]}</span>
              {matrix[dow].map((value, hour) => {
                const level = value / max;
                return (
                  <span
                    key={hour}
                    tabIndex={0}
                    aria-label={`${WEEKDAYS_LONG[dow]}, ${hour}h: ${value} visitantes`}
                    className="aspect-square rounded-[4px] outline-none ring-(--text) focus-visible:ring-2"
                    style={{
                      background: value ? `color-mix(in oklab, var(--accent-text) ${Math.round(18 + level * 82)}%, transparent)` : "var(--surface-3)",
                    }}
                    onMouseEnter={event => {
                      const box = event.currentTarget;
                      setTip({
                        x: box.offsetLeft + box.offsetWidth / 2,
                        y: box.offsetTop,
                        content: (
                          <>
                            <b className="capitalize">{WEEKDAYS_LONG[dow]}</b>, {hour}h–{hour + 1}h · <b>{value}</b> {value === 1 ? "visitante" : "visitantes"}
                          </>
                        ),
                      });
                    }}
                  />
                );
              })}
            </div>
          ))}
          <span />
          {Array.from({ length: 24 }, (_, hour) => (
            <span key={hour} className="text-center text-[10px] text-(--muted)">
              {hour % 3 === 0 ? `${hour}h` : ""}
            </span>
          ))}
        </div>
        <Tooltip tip={tip} />
      </div>
      <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-(--muted)">
        menos
        {[0.18, 0.45, 0.7, 1].map(level => (
          <span key={level} className="size-3 rounded-[3px]" style={{ background: `color-mix(in oklab, var(--accent-text) ${level * 100}%, transparent)` }} />
        ))}
        mais
      </div>
    </div>
  );
}

/** Lista de barras horizontais com rótulo, valor e porcentagem (origem, aparelho...). */
export function BarList({
  items,
  total,
}: {
  items: { key: string; label: ReactNode; icon?: ReactNode; value: number; extra?: ReactNode }[];
  total: number;
}) {
  const max = Math.max(1, ...items.map(item => item.value));
  return (
    <ul className="m-0 [display:grid] list-none gap-2.5 p-0">
      {items.map(item => (
        <li key={item.key} className="[display:grid] gap-1.5">
          <div className="flex items-center justify-between gap-3 text-[13.5px]">
            <span className="flex min-w-0 items-center gap-2 font-semibold [&_svg]:size-4 [&_svg]:flex-none [&_svg]:text-(--muted)">
              {item.icon}
              <span className="truncate">{item.label}</span>
            </span>
            <span className="flex flex-none items-baseline gap-2">
              {item.extra}
              <b>{fmtInt(item.value)}</b>
              <span className="w-9 text-right text-[12px] text-(--muted)">{total ? Math.round((item.value / total) * 100) : 0}%</span>
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
            <div className="h-full rounded-full bg-(--accent) transition-[width] duration-700 ease-out" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
