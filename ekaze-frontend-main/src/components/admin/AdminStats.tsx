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
      <AbasareTripsNowCard />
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

      {/* GCP Console Homepage Hero Welcome Banner (White & Coursera Blue) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Hero Main Section */}
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs text-slate-500 font-normal">Welcome, Admin</p>
            <h1 className="text-2xl font-normal text-slate-900 tracking-tight">
              Manage Ekaze with real-time verification & MoMo analytics
            </h1>

            {/* Checklist with Green Checkmarks */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2.5 text-xs text-slate-600 font-normal">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Access to NIDA database & worker identity verification</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-600 font-normal">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Instant MTN MoMo payout & revenue settlement</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-600 font-normal">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>24/7 Security audit logging and incident response</span>
              </div>
            </div>

            <div className="pt-3">
              <button
                onClick={() => navigateTo('profile')}
                className="px-4 py-1.5 bg-[#2478b8] hover:bg-[#1b6296] text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors cursor-pointer"
              >
                Edit Profile
              </button>
            </div>
          </div>

          {/* Right Section ("Other options") */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6 space-y-4">
            <p className="text-xs text-slate-500 font-medium">Other options</p>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-900">Try the latest verification models</p>
              <button
                onClick={() => navigateTo('workers')}
                className="text-xs text-[#2478b8] hover:underline font-medium cursor-pointer flex items-center gap-1"
              >
                <span>Try NIDA Sync</span>
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-900">Configure Ekaze for enterprise workloads</p>
              <button
                onClick={() => navigateTo('companies')}
                className="text-xs text-[#2478b8] hover:underline font-medium cursor-pointer flex items-center gap-1"
              >
                <span>Company setup</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminStats;