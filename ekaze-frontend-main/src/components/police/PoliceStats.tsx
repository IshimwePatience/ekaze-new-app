import { Card, CardContent } from "@/components/ui/card";
import AbasareTripsNowCard from "@/components/abasare/AbasareTripsNowCard";
import { DashboardStatCard, formatCompactNumber } from "@/components/common/DashboardStatCard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  FileText,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
} from "lucide-react";
import { usePoliceDashboard } from "@/hooks/usePoliceAnalytics";
import { useLanguage } from "@/contexts/LanguageContext";

const PoliceStats = () => {
  const { t } = useLanguage();
  const { data, isLoading, isError } = usePoliceDashboard();

  if (isLoading) {
    return (
      <div className="space-y-4 p-2">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-3 w-80 mt-1.5" />
          </div>
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 p-2">
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-5">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-destructive" />
              <div>
                <h3 className="font-semibold text-sm text-destructive">
                  {t("police.policeStats.loadError")}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("police.policeStats.loadErrorHint")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { statistics } = data.data || {};

  const totalIncidentsObj = statistics?.total_incidents || { value: 0, formatted_change: "0", trend: "neutral" };
  const pendingReviewObj = statistics?.pending_review || { value: 0, formatted_change: "0", trend: "neutral" };
  const resolvedObj = statistics?.resolved || { value: 0, formatted_change: "0", trend: "neutral" };
  const criticalCasesObj = statistics?.critical_cases || { value: 0, formatted_change: "0", trend: "neutral" };

  const stats = [
    {
      title: t("police.policeStats.totalIncidents"),
      value: (totalIncidentsObj.value ?? 0).toString(),
      subtitle: t("police.policeStats.inPeriod"),
      percentage: t("police.policeStats.vsPrevious"),
      icon: AlertTriangle,
    },
    {
      title: t("police.policeStats.pendingReview"),
      value: (pendingReviewObj.value ?? 0).toString(),
      subtitle: t("police.policeStats.awaitingAction"),
      percentage: t("police.policeStats.vsPrevious"),
      icon: FileText,
    },
    {
      title: t("police.policeStats.resolved"),
      value: (resolvedObj.value ?? 0).toString(),
      subtitle: t("police.policeStats.inPeriod"),
      percentage: t("police.policeStats.vsPrevious"),
      icon: CheckCircle2,
    },
    {
      title: t("police.policeStats.criticalCases"),
      value: (criticalCasesObj.value ?? 0).toString(),
      subtitle: t("police.policeStats.urgent"),
      percentage: t("police.policeStats.vsPrevious"),
      icon: XCircle,
    },
  ];

  const openIncidents = () => {
    localStorage.setItem("police_active_tab", "incidents");
    window.dispatchEvent(new CustomEvent("police-navigate", { detail: "incidents" }));
    window.dispatchEvent(new CustomEvent("dashboard-navigate", { detail: "incidents" }));
  };

  // Same layout as the other dashboards: cards on top, trips below.
  return (
    <div className="space-y-6 bg-white p-2 min-h-screen">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <DashboardStatCard
            key={stat.title}
            title={stat.title}
            value={formatCompactNumber(stat.value)}
            subtitle={stat.subtitle}
            meta="View incident reports"
            icon={stat.icon}
            onClick={openIncidents}
          />
        ))}
      </div>

      <AbasareTripsNowCard />
    </div>
  );
};

export default PoliceStats;
