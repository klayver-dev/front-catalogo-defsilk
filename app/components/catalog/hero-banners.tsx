"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { waLink } from "@/lib/catalog";
import type { Settings } from "@/types/api";
import { IconBrush, IconCart, IconTruck, IconWhatsapp } from "../icons";

type Banner = { key: string; icon: ReactNode; eyebrow: string; title: ReactNode; text: string; cta?: { label: string; href?: string } };

const AUTOPLAY_MS = 6000;

/** Rola até o slide `p` pela posição real dele (largura × índice pode passar do limite com larguras fracionadas). */
function slideTo(track: HTMLDivElement | null, p: number, behavior: ScrollBehavior) {
  const slide = track?.children[p] as HTMLElement | undefined;
  if (track && slide) track.scrollTo({ left: slide.offsetLeft, behavior });
}

/** Banners do topo do catálogo (texto), com troca automática e arrastar no celular. */
export function HeroBanners({ settings }: { settings?: Settings }) {
  const trackRef = useRef<HTMLDivElement>(null);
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
  // Trilho com um clone em cada ponta: [último, 1, 2, 3, primeiro]. Ao parar num clone, pula sem animação
  // para o slide verdadeiro, então o carrossel segue girando para sempre na mesma direção.
  const slides = count ? [banners[count - 1], ...banners, banners[0]] : [];
  const [pos, setPos] = useState(1);
  const index = (pos - 1 + count) % Math.max(count, 1);
  const settleRef = useRef<number | undefined>(undefined);

  const scrollToPos = (p: number, behavior: ScrollBehavior = "smooth") => slideTo(trackRef.current, p, behavior);
  const goTo = (i: number) => scrollToPos(i + 1);

  // Começa no primeiro slide verdadeiro e mantém o alinhamento ao redimensionar a tela.
  useEffect(() => {
    if (!count) return;
    const track = trackRef.current;
    if (!track) return;
    slideTo(track, 1, "instant");
    const onResize = () => slideTo(track, Math.round(track.scrollLeft / track.clientWidth), "instant");
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [count]);

  function handleScroll(el: HTMLDivElement) {
    const p = Math.round(el.scrollLeft / el.clientWidth);
    setPos(p);
    window.clearTimeout(settleRef.current);
    settleRef.current = window.setTimeout(() => {
      if (p === 0) scrollToPos(count, "instant");
      else if (p === count + 1) scrollToPos(1, "instant");
    }, 140);
  }

  useEffect(() => () => window.clearTimeout(settleRef.current), []);

  // Troca automática; para enquanto o visitante interage ou se ele prefere menos movimento.
  useEffect(() => {
    if (!count || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => slideTo(trackRef.current, pos + 1, "smooth"), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, pos, paused]);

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
      <div className="hero-track" ref={trackRef} onScroll={event => handleScroll(event.currentTarget)}>
        {slides.map((banner, s) => {
          const i = (s - 1 + count) % count;
          const clone = s === 0 || s === count + 1;
          const current = s === pos;
          return (
            <div
              className="hero-slide"
              key={clone ? `${banner.key}-clone-${s}` : banner.key}
              aria-roledescription="slide"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={clone || !current}
            >
              <span className="hero-eyebrow">
                {banner.icon}
                {banner.eyebrow}
              </span>
              <h1>{banner.title}</h1>
              <p>{banner.text}</p>
              {banner.cta ? (
                <a
                  className="btn btn-accent hero-cta"
                  href={banner.cta.href}
                  target="_blank"
                  rel="noopener"
                  tabIndex={current && !clone ? 0 : -1}
                >
                  <IconWhatsapp />
                  {banner.cta.label}
                </a>
              ) : null}
            </div>
          );
        })}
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
