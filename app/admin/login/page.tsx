import { Suspense } from "react";
import { LoginView } from "@/app/components/admin/login-view";

export const metadata = { title: "Entrar — Painel Déf Silk" };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginView />
    </Suspense>
  );
}
