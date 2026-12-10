import { Suspense } from "react";
import { AdminShell } from "@/app/components/admin/admin-shell";
import { BootLoader } from "@/app/components/admin/page-loader";

// O painel só aparece depois de confirmar a sessão no navegador; navegação "instantânea" não se aplica.
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/painel">) {
  // O painel depende da rota atual e da sessão do navegador: renderiza no cliente dentro do Suspense.
  return (
    <Suspense fallback={<BootLoader />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
