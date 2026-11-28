import { Suspense } from "react";
import { LoginView } from "@/app/components/admin/login-view";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginView />
    </Suspense>
  );
}
