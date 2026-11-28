"use client";

import { useTheme } from "@/hooks/use-theme";
import { IconMoon, IconSun } from "./icons";

/** Botão redondo de tema (header da loja e barra do painel no celular). */
export function ThemeToggle({ className = "hbtn" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  return (
    <button type="button" className={className} onClick={toggle} aria-label={dark ? "Ativar modo claro" : "Ativar modo escuro"}>
      {dark ? <IconSun /> : <IconMoon />}
    </button>
  );
}

/** Variante com texto usada no menu lateral do painel. */
export function ThemeToggleLabel() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";

  return (
    <button type="button" onClick={toggle}>
      {dark ? <IconSun /> : <IconMoon />}
      {dark ? "Modo claro" : "Modo escuro"}
    </button>
  );
}
