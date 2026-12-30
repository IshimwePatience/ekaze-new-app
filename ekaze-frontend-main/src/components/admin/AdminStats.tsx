import { Card, CardContent } from "@/components/ui/card";
import AbasareTripsNowCard from "@/components/abasare/AbasareTripsNowCard";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  ConsoleBuildingIcon,
  ConsoleUsersIcon,
  ConsoleAlertIcon,
  ConsoleBillingIcon,
} from "@/components/ui/ConsoleSidebarIcons";
import { useAdminDashboard } from "@/hooks/useAdminDashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import { DashboardStatCard, formatCompactNumber } from "@/components/common/DashboardStatCard";

const AdminStats = () => {
  const { t } = useLanguage();
  const { data, isLoading, isError } = useAdminDashboard();

  const navigateTo = (tab: string, userSubTab?: "companies" | "workers" | "admins") => {
    if (userSubTab) {
      sessionStorage.setItem("admin_users_initial_tab", userSubTab);
    }
    localStorage.setItem('admin_active_tab', tab);
    window.dispatchEvent(new CustomEvent('admin-tab-change', { detail: tab }));
  };

  if (isLoading) {
    return (
      <div className="space-y-5 bg-white p-2">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-8 w-56 bg-slate-100" />
            <Skeleton className="h-4 w-96 mt-2 bg-slate-100" />
          </div>
          <Skeleton className="h-6 w-32 bg-slate-100" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-5 bg-white p-2">
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <div>
                <h3 className="font-semibold text-destructive">{t("admin.adminStats.loadError")}</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("admin.adminStats.loadErrorHint")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const stats: any = (data as any)?.data?.statistics || (data as any)?.statistics || {};
  const companiesTotal = Number(stats?.companies?.total ?? stats?.users?.companies ?? 0);
  const driversTotal = Number(stats?.workers?.total ?? stats?.users?.workers ?? 0);
  const incidentsTotal = Number(stats?.incidents?.total ?? 0);
  const revenueTotal = Number(stats?.transactions?.total_revenue ?? 0);

  return (
    <div className="space-y-6 bg-white p-2 min-h-screen">
      {/* KPI Summary Cards (White & Blue theme) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <DashboardStatCard
          title="Companies"
          value={formatCompactNumber(companiesTotal)}
          subtitle="Registered partner companies"
          meta="View all companies"
          icon={ConsoleBuildingIcon}
          onClick={() => navigateTo("companies")}
        />
        <DashboardStatCard
          title="Drivers"
          value={formatCompactNumber(driversTotal)}
          subtitle="Registered fleet drivers"
          meta="View drivers directory"
          icon={ConsoleUsersIcon}
          onClick={() => navigateTo("users", "workers")}
        />
        <DashboardStatCard
          title="Incidents"
          value={formatCompactNumber(incidentsTotal)}
          subtitle="Reported incident cases"
          meta="Open incident reports"
          icon={ConsoleAlertIcon}
          onClick={() => navigateTo("incidents")}
        />
        <DashboardStatCard
          title="Total Revenue"
          value={`${formatCompactNumber(revenueTotal)} RWF`}
          subtitle="Collected platform fees"
          meta="View payments ledger"
          icon={ConsoleBillingIcon}
          onClick={() => navigateTo("payments")}
        />
      </div>

      <AbasareTripsNowCard />
    </div>
  );
};

export default AdminStats;