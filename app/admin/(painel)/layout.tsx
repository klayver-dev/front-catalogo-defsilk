import { Suspense } from "react";
import { AdminShell } from "@/app/components/admin/admin-shell";

export const metadata = { title: "Painel — Déf Silk" };

// O painel só aparece depois de confirmar a sessão no navegador; navegação "instantânea" não se aplica.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  // O painel depende da rota atual e da sessão do navegador: renderiza no cliente dentro do Suspense.
  return (
    <Suspense fallback={<div className="admin-loading">Carregando painel...</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
