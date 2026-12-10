"use client";

import type { ReactNode } from "react";
import { IconAlert, IconCheck, IconClose, IconGlobe, IconInfo, IconWhatsapp } from "../../icons";

/* Peças visuais do módulo de Marketing: prévias (Google, WhatsApp, Facebook), contador de caracteres e checklist. */

export function Counter({ value, ideal, max }: { value: number; ideal: [number, number]; max: number }) {
  const tone = value === 0 ? "text-(--muted)" : value > max ? "text-[#ff8a8a]" : value >= ideal[0] && value <= ideal[1] ? "text-(--accent-text)" : "text-[#f0c470]";
  return (
    <span className={`text-[11.5px] font-semibold tabular-nums ${tone}`} aria-label={`${value} de ${max} caracteres`}>
      {value}/{max}
    </span>
  );
}

export function PreviewLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <p className="m-0 mb-2 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[.06em] text-(--muted) [&_svg]:size-3.5">{icon}{children}</p>;
}

const cut = (text: string, size: number) => (text.length > size ? `${text.slice(0, size - 2).trimEnd()}…` : text);

/** Como o resultado pode aparecer na pesquisa do Google (aproximação: o Google decide o formato final). */
export function SerpPreview({ siteName, url, title, description, favicon, price }: { siteName: string; url: string; title: string; description: string; favicon?: string; price?: string }) {
  return (
    <div>
      <PreviewLabel icon={<IconGlobe />}>Prévia no Google</PreviewLabel>
      <div className="serp">
        <div className="serp-site">
          <span className="serp-favicon">
            {/* eslint-disable-next-line @next/next/no-img-element -- ícone informado */}
            <img src={favicon || "/icon-192.png"} alt="" />
          </span>
          <span className="min-w-0">
            <b>{siteName}</b>
            <small className="truncate">{url}</small>
          </span>
        </div>
        <h3>{cut(title, 62)}</h3>
        {price ? <p className="serp-price">{price}</p> : null}
        <p>{cut(description, 160) || <i>Sem descrição — o Google vai escolher um trecho da página.</i>}</p>
      </div>
    </div>
  );
}

export function WhatsappPreview({ title, description, image, host, link }: { title: string; description: string; image: string; host: string; link: string }) {
  return (
    <div>
      <PreviewLabel icon={<IconWhatsapp />}>Prévia no WhatsApp</PreviewLabel>
      <div className="wa-preview">
        <div className="wa-card">
          {image.startsWith("https://") ? (
            // eslint-disable-next-line @next/next/no-img-element -- prévia do link informado
            <img src={image} alt="" />
          ) : (
            <div className="wa-card-empty">sem imagem</div>
          )}
          <div className="wa-card-text">
            <b>{title}</b>
            <span>{description}</span>
            <small>{host}</small>
          </div>
        </div>
        <p>
          {link} <small>14:32 ✓✓</small>
        </p>
      </div>
    </div>
  );
}

export function FacebookPreview({ title, description, image, host }: { title: string; description: string; image: string; host: string }) {
  return (
    <div>
      <PreviewLabel icon={<IconGlobe />}>Prévia no Facebook / Instagram (direct)</PreviewLabel>
      <div className="fb-preview">
        {image.startsWith("https://") ? (
          // eslint-disable-next-line @next/next/no-img-element -- prévia do link informado
          <img src={image} alt="" />
        ) : (
          <div className="fb-empty">sem imagem</div>
        )}
        <div className="fb-text">
          <small>{host.toUpperCase()}</small>
          <b>{cut(title, 88)}</b>
          <span>{cut(description, 110)}</span>
        </div>
      </div>
    </div>
  );
}

export type Check = { ok: boolean; text: string; level?: "error" | "warning" | "info" };

export function CheckIcon({ check }: { check: Check }) {
  return check.ok ? <IconCheck /> : check.level === "error" ? <IconClose /> : check.level === "info" ? <IconInfo /> : <IconAlert />;
}

export function CheckList({ checks }: { checks: Check[] }) {
  return (
    <ul className="check-list">
      {checks.map(check => (
        <li key={check.text} className={check.ok ? "is-ok" : `is-${check.level ?? "warning"}`}>
          <CheckIcon check={check} />
          <span>{check.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Anel de pontuação 0–100 com cor por faixa. */
export function ScoreRing({ value, size = 56, label }: { value: number; size?: number; label?: string }) {
  const tone = value >= 80 ? "var(--accent)" : value >= 50 ? "#f0c470" : "#ff8a8a";
  return (
    <span className="score-ring" style={{ width: size, height: size, ["--v" as string]: value, ["--tone" as string]: tone }} role="img" aria-label={label ?? `${value} de 100`}>
      <b>{value}</b>
    </span>
  );
}

/** Selo de status de integração (Conectado / Falta configurar / Desligado). */
export function StatusPill({ state, children }: { state: "ok" | "pending" | "off" | "error"; children: ReactNode }) {
  return <span className={`status-pill is-${state}`}>{children}</span>;
}
