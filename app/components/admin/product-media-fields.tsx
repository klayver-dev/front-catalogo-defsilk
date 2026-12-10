"use client";

import { useRef, useState } from "react";
import { ACCEPTED_IMAGE_TYPES, ACCEPTED_VIDEO_TYPES, MAX_VIDEO_BYTES } from "@/app/schemas/product-form.schema";
import { MAX_PHOTOS, youtubeEmbed } from "@/lib/catalog";
import { resizeImage } from "@/lib/image";
import { toast } from "react-toastify";
import { IconImage, IconTrash, IconVideo } from "../icons";
import { WithHelp } from "../help";

export type FormImage = ({ kind: "existing"; id: string; url: string } | { kind: "new"; key: string; file: File; url: string }) & { alt: string };

export type FormVideo =
  | { kind: "url"; url: string }
  | { kind: "existing"; url: string; name: string | null }
  | { kind: "new"; file: File; url: string; name: string };

type Props = {
  images: FormImage[];
  onImagesChange: (images: FormImage[]) => void;
  video: FormVideo | null;
  onVideoChange: (video: FormVideo | null) => void;
  disabled?: boolean;
};

const revoke = (url: string) => url.startsWith("blob:") && URL.revokeObjectURL(url);

/** Seção "2. Fotos e vídeo": até 3 fotos (a primeira é a capa) e 1 vídeo (arquivo ou link). */
export function ProductMediaFields({ images, onImagesChange, video, onVideoChange, disabled }: Props) {
  const filePick = useRef<HTMLInputElement>(null);
  const videoPick = useRef<HTMLInputElement>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [processing, setProcessing] = useState(false);
  const free = MAX_PHOTOS - images.length;

  async function addFiles(fileList: FileList | null) {
    const files = [...(fileList ?? [])];
    if (!files.length) return;

    const valid = files.filter(file => ACCEPTED_IMAGE_TYPES.includes(file.type));
    if (valid.length < files.length) toast.warning("Use fotos JPG, PNG ou WEBP");
    if (valid.length > free) toast.warning(`Máximo de ${MAX_PHOTOS} fotos — usei só ${free}`);

    setProcessing(true);
    try {
      const added: FormImage[] = [];
      for (const file of valid.slice(0, free)) {
        const resized = await resizeImage(file);
        added.push({ kind: "new", key: crypto.randomUUID(), file: resized, url: URL.createObjectURL(resized), alt: "" });
      }
      onImagesChange([...images, ...added]);
    } catch {
      toast.warning("Não foi possível ler uma das fotos");
    } finally {
      setProcessing(false);
    }
  }

  function removeImage(index: number) {
    revoke(images[index].url);
    onImagesChange(images.filter((_, i) => i !== index));
  }

  function makeCover(index: number) {
    if (!index) return;
    const next = [...images];
    next.unshift(next.splice(index, 1)[0]);
    onImagesChange(next);
  }

  function pickVideo(file: File | undefined) {
    if (!file) return;
    if (!ACCEPTED_VIDEO_TYPES.includes(file.type)) return toast.warning("Use um vídeo MP4, WEBM ou MOV");
    if (file.size > MAX_VIDEO_BYTES) return toast.warning("Vídeo muito grande (máx. 50 MB)");
    if (video?.kind === "new") revoke(video.url);
    onVideoChange({ kind: "new", file, url: URL.createObjectURL(file), name: file.name });
  }

  function applyLink() {
    const url = videoUrl.trim();
    if (!/^https:\/\//.test(url)) return toast.warning("Cole um link começando com https://");
    onVideoChange({ kind: "url", url });
    setVideoUrl("");
  }

  function removeVideo() {
    if (video?.kind === "new") revoke(video.url);
    onVideoChange(null);
  }

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>2. Fotos e vídeo</h2>
          <p>Até {MAX_PHOTOS} fotos e 1 vídeo. A primeira foto é a capa — toque numa foto para torná-la capa.</p>
        </div>
        <span className="tag">
          {images.length}/{MAX_PHOTOS} fotos
        </span>
      </div>
      <div className="panel-body" style={{ display: "grid", gap: 20 }}>
        <div className="media-grid">
          {images.map((image, i) => (
            <div className={`upload-thumb${image.kind === "new" ? " is-new" : ""}`} key={image.kind === "new" ? image.key : image.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- prévia local ou do Blob */}
              <img src={image.url} alt="" onClick={() => makeCover(i)} style={{ cursor: "pointer" }} />
              <button type="button" className="rm" onClick={() => removeImage(i)} aria-label="Remover foto" disabled={disabled}>
                ×
              </button>
              {i === 0 ? <span className="main-flag">CAPA</span> : null}
            </div>
          ))}
          {free > 0 ? (
            <button type="button" className="upload-add" onClick={() => filePick.current?.click()} disabled={disabled || processing}>
              <IconImage />
              {processing ? "Lendo..." : "Foto"}
            </button>
          ) : null}
        </div>

        {images.length ? (
          <div className="alt-list">
            <div className="field">
              <span>
                <WithHelp k="product.alt">Descrição das fotos</WithHelp>{" "}
                <em style={{ fontStyle: "normal", color: "var(--muted)", fontWeight: 500 }}>(texto alternativo — ajuda no Google Imagens)</em>
              </span>
            </div>
            {images.map((image, i) => (
              <label key={image.kind === "new" ? image.key : image.id} className="alt-row">
                {/* eslint-disable-next-line @next/next/no-img-element -- miniatura */}
                <img src={image.url} alt="" />
                <input
                  className="input"
                  maxLength={125}
                  placeholder={i === 0 ? "Ex.: Sacola kraft com logo verde impresso" : "Descreva o que aparece na foto"}
                  value={image.alt}
                  disabled={disabled}
                  onChange={event => onImagesChange(images.map((item, index) => (index === i ? { ...item, alt: event.target.value } : item)))}
                  aria-label={`Descrição da foto ${i + 1}`}
                />
              </label>
            ))}
          </div>
        ) : null}

        <div className="video-box">
          <div className="field">
            <span>
              Vídeo do produto <em style={{ fontStyle: "normal", color: "var(--muted)", fontWeight: 500 }}>(opcional)</em>
            </span>
          </div>
          {video ? (
            <div>
              <div className="video-preview">
                {video.kind === "url" && youtubeEmbed(video.url) ? (
                  <iframe src={youtubeEmbed(video.url)!} title="Vídeo do produto" allowFullScreen />
                ) : (
                  <video src={video.url} controls playsInline preload="metadata" />
                )}
              </div>
              <div className="video-actions" style={{ marginTop: 10 }}>
                <span className="tag tag-accent">{video.kind === "url" ? "Link" : video.name || "Arquivo"}</span>
                <button type="button" className="btn btn-danger btn-sm" onClick={removeVideo} disabled={disabled}>
                  <IconTrash />
                  Remover vídeo
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="video-actions">
                <button type="button" className="btn btn-outline" onClick={() => videoPick.current?.click()} disabled={disabled}>
                  <IconVideo />
                  Enviar vídeo
                </button>
                <span className="hint" style={{ margin: 0 }}>
                  MP4 do celular, até 50 MB
                </span>
              </div>
              <div className="or" style={{ marginTop: 12 }}>
                ou cole um link
              </div>
              <div className="video-actions" style={{ marginTop: 12, maxWidth: 520 }}>
                <input
                  className="input"
                  placeholder="https://youtube.com/..."
                  style={{ flex: 1, minWidth: 200 }}
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyLink();
                    }
                  }}
                />
                <button type="button" className="btn btn-black" onClick={applyLink} disabled={disabled}>
                  Usar link
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <input
        ref={filePick}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        multiple
        hidden
        onChange={e => {
          void addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={videoPick}
        type="file"
        accept={ACCEPTED_VIDEO_TYPES.join(",")}
        hidden
        onChange={e => {
          pickVideo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </section>
  );
}
