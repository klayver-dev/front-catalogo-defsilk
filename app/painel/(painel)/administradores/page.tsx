import { AdminsManager } from "@/app/components/admin/admins-manager";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function AdminsPage() {
  return <AdminsManager />;
}
