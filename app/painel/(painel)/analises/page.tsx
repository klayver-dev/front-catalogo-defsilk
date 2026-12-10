import { AnalyticsDashboard } from "@/app/components/admin/analytics/analytics-dashboard";

// O painel só renderiza após confirmar a sessão no navegador (ver layout).
export const instant = false;

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
