/* Rótulos e formatação das análises de acesso (painel). */

export const SOURCE_LABEL: Record<string, string> = {
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  google: "Google",
  facebook: "Facebook",
  tiktok: "TikTok",
  youtube: "YouTube",
  busca: "Outras buscas",
  x: "X (Twitter)",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  email: "E-mail",
  direto: "Direto / sem origem",
  outro: "Outros sites",
};

export const sourceLabel = (source: string) => SOURCE_LABEL[source] ?? source.charAt(0).toUpperCase() + source.slice(1);

export const DEVICE_LABEL: Record<string, string> = { mobile: "Celular", desktop: "Computador", tablet: "Tablet" };

export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const WEEKDAYS_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export const fmtInt = (value: number) => value.toLocaleString("pt-BR");

/** "há 5 min", "há 3 h", "ontem", "há 4 dias" */
export function timeAgo(iso: string, now = Date.now()) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.round(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "ontem" : `há ${days} dias`;
}

/** Variação em relação ao período anterior (null quando não há base de comparação). */
export function delta(current: number, previous: number) {
  if (!previous) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export type Temperature = { label: string; tone: string };

/** Pontuação de interesse → temperatura do lead. */
export function temperature(score: number): Temperature {
  if (score >= 14) return { label: "Quente", tone: "bg-[rgba(232,93,61,.16)] text-[#ff9b7d]" };
  if (score >= 7) return { label: "Morno", tone: "bg-[rgba(230,170,60,.16)] text-[#f0c470]" };
  return { label: "Frio", tone: "bg-(--blue-soft) text-(--blue-text)" };
}
