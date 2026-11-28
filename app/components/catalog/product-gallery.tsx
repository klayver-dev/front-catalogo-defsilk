"use client";

import { useRef, useState } from "react";
import { youtubeEmbed } from "@/lib/catalog";
import type { ProductVideo } from "@/types/api";
import { IconPlay } from "../icons";

type Media = { kind: "img"; src: string } | { kind: "video"; video: ProductVideo };

/** Galeria com slides (arrastar no celular) + miniaturas; até 3 fotos e o vídeo por último. */
export function ProductGallery({ name, photos, video }: { name: string; photos: string[]; video: ProductVideo | null }) {
  const slidesRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);

  const media: Media[] = photos.map(src => ({ kind: "img", src }));
  if (video) media.push({ kind: "video", video });

  const goSlide = (i: number) => {
    const slides = slidesRef.current;
    slides?.scrollTo({ left: slides.clientWidth * i, behavior: "smooth" });
  };

  const onScroll = () => {
    const slides = slidesRef.current;
    if (!slides) return;
    const i = Math.round(slides.scrollLeft / slides.clientWidth);
    setIndex(i);
    if (media[i]?.kind !== "video") videoRef.current?.pause(); // pausa o vídeo ao sair dele
  };

  return (
    <div className="gallery">
      <div className="slides-wrap">
        <div className="slides" ref={slidesRef} onScroll={onScroll}>
          {media.map((item, i) =>
            item.kind === "img" ? (
              <div className="slide" key={item.src + i}>
                {/* eslint-disable-next-line @next/next/no-img-element -- foto do Vercel Blob */}
                <img src={item.src} alt={`${name} — foto ${i + 1}`} loading={i ? "lazy" : undefined} />
              </div>
            ) : (
              <div className="slide is-video" key="video">
                <VideoPlayer video={item.video} videoRef={videoRef} />
              </div>
            ),
          )}
        </div>
        {media.length > 1 ? (
          <span className="slide-count">
            {index + 1}/{media.length}
          </span>
        ) : null}
      </div>
      {media.length > 1 ? (
        <div className="thumbs">
          {media.map((item, i) =>
            item.kind === "img" ? (
              <button type="button" key={item.src + i} className={i === index ? "active" : ""} onClick={() => goSlide(i)} aria-label={`Foto ${i + 1}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura */}
                <img src={item.src} alt="" />
              </button>
            ) : (
              <button type="button" key="video" className={`thumb-video${i === index ? " active" : ""}`} onClick={() => goSlide(i)} aria-label="Vídeo">
                <IconPlay />
                <span>VÍDEO</span>
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  );
}

function VideoPlayer({ video, videoRef }: { video: ProductVideo; videoRef: React.RefObject<HTMLVideoElement | null> }) {
  const embed = video.type === "url" ? youtubeEmbed(video.url) : null;

  if (embed) {
    return (
      <iframe
        src={embed}
        title="Vídeo do produto"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    );
  }

  return <video ref={videoRef} src={video.url} controls playsInline preload="metadata" />;
}
