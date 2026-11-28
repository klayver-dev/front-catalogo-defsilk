import { useEffect } from "react";
import { refreshSession } from "@/lib/auth-client";
import { useAuthStore } from "@/store/auth.store";

/**
 * Recupera a sessão ao abrir o painel (o access token vive só em memória).
 * Usa o refresh compartilhado, então montagens repetidas não geram renovações duplicadas.
 */
export function useSessionBootstrap() {
  const status = useAuthStore(state => state.status);

  useEffect(() => {
    if (status === "idle") void refreshSession();
  }, [status]);

  return status;
}
