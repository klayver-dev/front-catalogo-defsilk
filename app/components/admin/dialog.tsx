"use client";

import { useEffect, useState, type ComponentProps, type FormEventHandler, type ReactNode } from "react";
import { useBodyScrollLock } from "@/hooks/use-ui-effects";
import { IconClose, IconEye, IconEyeOff, IconTrash } from "../icons";

/** Fecha com Esc enquanto `enabled`. */
function useEscape(onEscape: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEscape, enabled]);
}

type FormModalProps = {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  submitLabel: string;
  pending?: boolean;
  children: ReactNode;
};

/** Modal pequeno de cadastro/edição (categorias, administradores). */
export function FormModal({ title, subtitle, onClose, onSubmit, submitLabel, pending = false, children }: FormModalProps) {
  useBodyScrollLock(true);
  useEscape(onClose, !pending);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.target === e.currentTarget && !pending && onClose()}>
      <form className="modal modal-sm" onSubmit={onSubmit} noValidate>
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p className="modal-sub">{subtitle}</p> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar" disabled={pending}>
            <IconClose />
          </button>
        </div>
        <div className="modal-body modal-form">{children}</div>
        <div className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-accent" disabled={pending}>
            {pending ? "Salvando..." : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

type ConfirmProps = {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  /** Sem `onConfirm` o diálogo só informa (ex.: exclusão bloqueada). */
  onConfirm?: () => void;
  onCancel: () => void;
  /** Ações que não destroem nada (ex.: publicar) usam o tom verde e outro ícone. */
  tone?: "danger" | "accent";
  icon?: ReactNode;
  pendingLabel?: string;
};

/** Confirmação antes de excluir (ou de outra ação importante, com `tone="accent"`). */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Excluir",
  pending = false,
  onConfirm,
  onCancel,
  tone = "danger",
  icon,
  pendingLabel = "Excluindo...",
}: ConfirmProps) {
  const accent = tone === "accent";
  useBodyScrollLock(true);
  useEscape(onCancel, !pending);

  return (
    <div className="modal-overlay modal-center" role="alertdialog" aria-modal="true" aria-label={title} onMouseDown={e => e.target === e.currentTarget && !pending && onCancel()}>
      <div className="modal modal-confirm">
        <div className={`confirm-icon ${accent ? "bg-(--accent-soft)! text-(--accent-text)!" : ""}`}>{icon ?? <IconTrash />}</div>
        <h2>{title}</h2>
        <div className="confirm-text">{message}</div>
        <div className="confirm-actions">
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={pending} autoFocus={!onConfirm}>
            {onConfirm ? "Cancelar" : "Entendi"}
          </button>
          {onConfirm ? (
            <button type="button" className={`btn ${accent ? "btn-accent" : "btn-danger-solid"}`} onClick={onConfirm} disabled={pending} autoFocus>
              {pending ? pendingLabel : confirmLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Campo de senha com botão de mostrar/esconder. Aceita o `register` do React Hook Form. */
export function PasswordInput({ className = "input", ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-field">
      <input {...props} className={className} type={visible ? "text" : "password"} />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? "Esconder senha" : "Mostrar senha"}
        aria-pressed={visible}
      >
        {visible ? <IconEyeOff /> : <IconEye />}
      </button>
    </div>
  );
}
