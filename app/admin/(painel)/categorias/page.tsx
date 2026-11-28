import { CategoriesManager } from "@/app/components/admin/categories-manager";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function CategoriesPage() {
  return <CategoriesManager />;
}
