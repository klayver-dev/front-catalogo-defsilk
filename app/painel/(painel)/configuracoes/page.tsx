import { SettingsPage } from "@/app/components/admin/settings-form";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function ConfigPage() {
  return <SettingsPage />;
}
