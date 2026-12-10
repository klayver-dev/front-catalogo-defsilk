"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { catalogService } from "@/app/services/catalog.service";
import { catalogKeys } from "@/hooks/use-catalog";
import { errorMessage } from "@/lib/api";
import type { HelpKey } from "@/lib/help-texts";
import type { Settings } from "@/types/api";
import { WithHelp } from "../../help";
import { PageLoader } from "../page-loader";

/** Lê as configurações sempre do banco ao abrir a tela (o formulário nunca começa com dados velhos). */
export function SettingsGate({ label, children }: { label: string; children: (settings: Settings) => ReactNode }) {
  const settings = useQuery({ queryKey: catalogKeys.settings, queryFn: catalogService.settings, staleTime: 0, refetchOnMount: "always" });
  if (settings.isPending || (settings.isFetching && !settings.isFetchedAfterMount)) return <PageLoader label={label} variant="form" />;
  if (settings.isError) {
    return (
      <div className="empty">
        {errorMessage(settings.error, "Não foi possível carregar as configurações.")}
        <br />
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void settings.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  }
  return <>{children(settings.data)}</>;
}

export type Tab<K extends string> = { key: K; label: string; badge?: ReactNode };

/** Abas acessíveis (setas do teclado trocam de aba). Rolam na horizontal no celular. */
export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: Tab<K>[]; value: K; onChange: (key: K) => void }) {
  return (
    <div
      className="mk-tabs"
      role="tablist"
      onKeyDown={event => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const index = tabs.findIndex(tab => tab.key === value);
        const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        onChange(next.key);
        (event.currentTarget.querySelector(`[data-key="${next.key}"]`) as HTMLButtonElement | null)?.focus();
      }}
    >
      {tabs.map(tab => (
        <button
          key={tab.key}
          type="button"
          role="tab"
          data-key={tab.key}
          aria-selected={tab.key === value}
          tabIndex={tab.key === value ? 0 : -1}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
          {tab.badge}
        </button>
      ))}
    </div>
  );
}

export function Panel({ title, sub, help, aside, children, bodyClass = "" }: { title: string; sub?: string; help?: HelpKey; aside?: ReactNode; children: ReactNode; bodyClass?: string }) {
  return (
    <section className="panel m-0!">
      <div className="panel-head">
        <div className="min-w-0">
          <h2>{help ? <WithHelp k={help}>{title}</WithHelp> : title}</h2>
          {sub ? <p>{sub}</p> : null}
        </div>
        {aside}
      </div>
      <div className={`panel-body ${bodyClass}`}>{children}</div>
    </section>
  );
}

export function Field({
  label,
  help,
  error,
  hint,
  full,
  right,
  children,
}: {
  label: string;
  help?: HelpKey;
  error?: string;
  hint?: ReactNode;
  full?: boolean;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className={`field${full ? " full" : ""}`}>
      <span className={right ? "flex items-center justify-between gap-2" : ""}>
        {help ? <WithHelp k={help}>{label}</WithHelp> : label}
        {right}
      </span>
      {children}
      {error ? <em className="field-error">{error}</em> : hint ? <em>{hint}</em> : null}
    </label>
  );
}

export function SaveBar({ pending, dirty, label = "Salvar" }: { pending: boolean; dirty: boolean; label?: string }) {
  return (
    <div className="mk-save">
      <span>{dirty ? "Alterações não salvas" : "Tudo salvo"}</span>
      <button type="submit" className="btn btn-accent" disabled={pending || !dirty}>
        {pending ? "Salvando..." : label}
      </button>
    </div>
  );
}

export const siteHost = (settings: Settings) =>
  (settings.siteUrl || (typeof window === "undefined" ? "" : window.location.origin)).replace(/^https?:\/\//, "");
