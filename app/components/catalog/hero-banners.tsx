"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { waLink } from "@/lib/catalog";
import type { Settings } from "@/types/api";
import { IconBrush, IconCart, IconTruck, IconWhatsapp } from "../icons";

type Banner = { key: string; icon: ReactNode; eyebrow: string; title: ReactNode; text: string; cta?: { label: string; href?: string } };

const AUTOPLAY_MS = 6000;

/** Banners do topo do catálogo (texto), com troca automática e arrastar no celular. */
export function HeroBanners({ settings }: { settings?: Settings }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const wa = settings ? waLink(settings.whatsapp, "Olá! Vim pelo catálogo e quero personalizar com a minha marca.") : undefined;

  const banners: Banner[] = settings
    ? [
        {
          key: "pedido",
          icon: <IconCart />,
          eyebrow: "Como comprar",
          title: (
            <>
              {settings.heroTitle} {settings.heroHighlight ? <span className="hl">{settings.heroHighlight}</span> : null}
            </>
          ),
          text: "Pedido mínimo de 100 unidades · Arte personalizada com a sua marca",
        },
        {
          key: "arte",
          icon: <IconBrush />,
          eyebrow: "Personalização",
          title: (
            <>
              Embalagens com a <span className="hl">cara da sua marca</span>
            </>
          ),
          text: "Envie sua logo e cores: a gente monta a arte para você aprovar antes de produzir.",
          cta: { label: "Falar no WhatsApp", href: wa },
        },
        {
          key: "entrega",
          icon: <IconTruck />,
          eyebrow: "Entrega",
          title: (
            <>
              Enviamos para <span className="hl hl-blue">todo o Brasil</span>
            </>
          ),
          text: "Produção em média de 7 a 10 dias úteis após a aprovação da arte.",
        },
      ]
    : [];

  const count = banners.length;

  const goTo = (i: number) => {
    const track = trackRef.current;
    if (track) track.scrollTo({ left: track.clientWidth * i, behavior: "smooth" });
  };

  // Troca automática; para enquanto o visitante interage ou se ele prefere menos movimento.
  useEffect(() => {
    if (!count || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const track = trackRef.current;
      if (track) track.scrollTo({ left: track.clientWidth * ((index + 1) % count), behavior: "smooth" });
    }, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, index, paused]);

  if (!settings) {
    return (
      <section className="hero" aria-busy="true">
        <div className="hero-skeleton">
          <div className="skeleton dark" style={{ width: 110, height: 22, borderRadius: 999 }} />
          <div className="skeleton dark" style={{ width: "min(640px, 90%)", height: 34 }} />
          <div className="skeleton dark" style={{ width: "min(460px, 70%)", height: 34 }} />
          <div className="skeleton dark" style={{ width: "min(380px, 60%)", height: 16, marginTop: 6 }} />
        </div>
      </section>
    );
  }

  return (
    <section
      className="hero"
      aria-roledescription="carrossel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div
        className="hero-track"
        ref={trackRef}
        onScroll={event => {
          const el = event.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {banners.map((banner, i) => (
          <div className="hero-slide" key={banner.key} aria-roledescription="slide" aria-label={`${i + 1} de ${count}`} aria-hidden={i !== index}>
            <span className="hero-eyebrow">
              {banner.icon}
              {banner.eyebrow}
            </span>
            <h1>{banner.title}</h1>
            <p>{banner.text}</p>
            {banner.cta ? (
              <a className="btn btn-accent hero-cta" href={banner.cta.href} target="_blank" rel="noopener" tabIndex={i === index ? 0 : -1}>
                <IconWhatsapp />
                {banner.cta.label}
              </a>
            ) : null}
          </div>
        ))}
      </div>
      <div className="hero-dots">
        {banners.map((banner, i) => (
          <button
            key={banner.key}
            type="button"
            className={i === index ? "active" : ""}
            onClick={() => goTo(i)}
            aria-label={`Ver banner ${i + 1}`}
            aria-current={i === index}
          />
        ))}
      </div>
    </section>
  );
}
