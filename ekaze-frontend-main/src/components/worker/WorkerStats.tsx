import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertCircle } from "lucide-react";
import {
  ConsoleAlertIcon,
  ConsoleBriefcaseIcon,
  ConsoleSparkleIcon,
  ConsoleClockIcon,
} from "@/components/ui/ConsoleSidebarIcons";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { tripsApi } from "@/api/abasareService";
import AbasareTripsNowCard from "@/components/abasare/AbasareTripsNowCard";
import { DashboardStatCard, formatCompactNumber } from "@/components/common/DashboardStatCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkerDashboard, useUpdateWorkerAvailability } from "@/hooks/useWorkerOwner";
import { format } from "date-fns";
import { useLanguage } from "@/contexts/LanguageContext";

const WorkerStats = () => {
  const { t } = useLanguage();

  const { data, isLoading, isError } = useWorkerDashboard();
  const { user: authUser } = useAuth();
  const isVipDriver = (authUser as any)?.worker?.driver_category === "vip_cars";
  // VIP Cars drivers: trips instead of job placement
  const finishedTrips = useQuery({
    queryKey: ["abasare-trips", "own-finished-count"],
    queryFn: () => tripsApi.list({ status: "finished", per_page: 1 }),
    enabled: isVipDriver,
  });
  const activeTrips = useQuery({
    queryKey: ["abasare-trips", "own-active-count"],
    queryFn: () => tripsApi.list({ status: "active", per_page: 1 }),
    enabled: isVipDriver,
  });
  const openMyTrips = (tab: "all" | "active" | "finished") => {
    sessionStorage.setItem("abasare_trips_initial_tab", tab);
    localStorage.setItem("worker_active_tab", "my-trips");
    window.dispatchEvent(new CustomEvent("worker-navigate", { detail: "my-trips" }));
  };
  const updateAvailability = useUpdateWorkerAvailability();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<'available' | 'unavailable' | null>(null);

  const handleToggleClick = () => {
    if (!data?.data?.worker) return;
    const isHiredCheck = data.data.worker.availability_status === 'hired' || Boolean(data.data.statistics?.active_employment) || Boolean(data.data.current_employment && (data.data.current_employment as any).status === 'active');
    if (isHiredCheck) return;

    const currentStatus = data.data.worker.availability_status;
    const nextStatus = currentStatus === 'available' ? 'unavailable' : 'available';
    setPendingStatus(nextStatus);
    setShowConfirmDialog(true);
  };

  const handleConfirmToggle = () => {
    if (!pendingStatus) return;
    updateAvailability.mutate({ availability_status: pendingStatus });
    setShowConfirmDialog(false);
    setPendingStatus(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-6 w-44" />
            <Skeleton className="h-3 w-80 mt-1.5" />
          </div>
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[...Array(2)].map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="space-y-4">
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-5">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-destructive" />
              <div>
                <h3 className="font-semibold text-sm text-destructive">{t("worker.workerStats.loadError")}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {t("worker.workerStats.loadErrorHint")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { user, worker, statistics, current_employment } = data.data;
  const isHired = worker.availability_status === 'hired' || Boolean(statistics?.active_employment) || Boolean(current_employment && (current_employment as any).status === 'active');

  const incidentsCount = Number((statistics as any)?.incidents_count ?? (statistics as any)?.incidents ?? 0);
  const activeJobsCount = Number(statistics?.active_employments ?? statistics?.active_jobs ?? (current_employment ? 1 : 0));
  const avgRating = Number(statistics?.average_rating ?? statistics?.rating ?? worker?.rating ?? 5.0);
  const totalReviews = Number((statistics as any)?.total_ratings ?? 0);

  const navigateTo = (tab: string) => {
    localStorage.setItem('worker_active_tab', tab);
    window.dispatchEvent(new CustomEvent('worker-navigate', { detail: tab }));
  };

  return (
    <div className="space-y-6 bg-white p-2">
      {/* Driver KPI Summary Cards (White & Blue theme) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <DashboardStatCard
          title="Incidents"
          value={formatCompactNumber(incidentsCount)}
          subtitle="Reported incident records"
          meta="View incident reports"
          icon={ConsoleAlertIcon}
          onClick={() => navigateTo("incidents")}
        />
        {isVipDriver ? (
          (activeTrips.data?.pagination.total ?? 0) > 0 ? (
            <DashboardStatCard
              title="Trip in progress"
              value={formatCompactNumber(activeTrips.data?.pagination.total ?? 0)}
              subtitle={`${formatCompactNumber(finishedTrips.data?.pagination.total ?? 0)} trips completed`}
              meta="Open to finish the trip"
              icon={ConsoleClockIcon}
              onClick={() => openMyTrips("active")}
            />
          ) : (
            <DashboardStatCard
              title="Trips completed"
              value={formatCompactNumber(finishedTrips.data?.pagination.total ?? 0)}
              subtitle="Trips you finished"
              meta="View completed trips"
              icon={ConsoleClockIcon}
              onClick={() => openMyTrips("finished")}
            />
          )
        ) : (
          <DashboardStatCard
            title="Active Job"
            value={formatCompactNumber(activeJobsCount)}
            subtitle={activeJobsCount > 0 ? "Active driving contract" : "No active placement"}
            meta="View work history"
            icon={ConsoleBriefcaseIcon}
            onClick={() => navigateTo("work-history")}
          />
        )}
        <DashboardStatCard
          title="Rating"
          value={totalReviews > 0 ? `${avgRating.toFixed(1)} ★` : "—"}
          subtitle={
            totalReviews > 0
              ? `Out of 5.0 (${totalReviews} ${totalReviews === 1 ? "review" : "reviews"})`
              : "No ratings yet"
          }
          meta="View driver profile"
          icon={ConsoleSparkleIcon}
          onClick={() => navigateTo("profile")}
        />
      </div>

      {isVipDriver && <AbasareTripsNowCard own />}

      {/* GCP Console Homepage Hero Welcome Banner (White & Coursera Blue) */}
      {!isVipDriver && (
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            <p className="text-xs text-slate-500 font-normal">Welcome, {worker.first_name || "Worker"}</p>
            <h1 className="text-2xl font-normal text-slate-900 tracking-tight">
              Manage your work status & driver profile
            </h1>

            <div className="space-y-2 pt-2">
              <div className="flex items-center gap-2.5 text-xs text-slate-600 font-normal">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>NIDA Identity Verified & Approved Profile</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-slate-600 font-normal">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Verified Driver Credentials & Work History</span>
              </div>
            </div>

            <div className="pt-3 flex items-center gap-3 flex-wrap">
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigateTo('profile')}
                className="px-4 py-1.5 border border-[#2478b8] text-[#2478b8] hover:bg-blue-50 text-xs font-semibold rounded shadow-2xs transition-colors cursor-pointer"
              >
                View Profile
              </Button>
            </div>
          </div>

          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6 space-y-4">
            <p className="text-xs text-slate-500 font-medium">Quick options</p>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-900">Work Status</p>
              {isHired ? (
                <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-300 inline-block">
                  Hired (Active Contract)
                </span>
              ) : (
                <span className={`text-xs font-semibold capitalize ${worker.availability_status === 'available' ? 'text-emerald-700' : 'text-slate-600'
                  }`}>
                  {worker.availability_status || "Available"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Confirmation Dialog for changing availability */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent className="max-w-md bg-white rounded-xl p-6 shadow-xl border border-slate-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold text-slate-900">
              Confirm Status Change
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-slate-600 mt-2">
              {pendingStatus === 'unavailable'
                ? "Are you sure you want to change your status to Unavailable? You will be marked as unavailable and employers will not be able to hire you."
                : "Are you sure you want to change your status to Available? Employers will be able to discover and hire you."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-5 gap-2 flex sm:justify-end">
            <AlertDialogCancel
              disabled={updateAvailability.isPending}
              className="text-xs font-semibold px-4 py-2 border border-slate-200"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggle}
              disabled={updateAvailability.isPending}
              className={`text-xs font-semibold px-4 py-2 text-white ${pendingStatus === 'unavailable'
                ? "bg-red-600 hover:bg-red-700"
                : "bg-[#2478b8] hover:bg-[#1b6296]"
                }`}
            >
              {pendingStatus === 'unavailable' ? "Yes, Set Unavailable" : "Yes, Set Available"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default WorkerStats;