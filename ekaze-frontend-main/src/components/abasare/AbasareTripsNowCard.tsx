import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { tripsApi, type AbasareTrip } from "@/api/abasareService";

type Filter = "all" | "active" | "finished";
const FILTERS: Record<Filter, string> = { all: "Everything", active: "In progress", finished: "Finished today" };

const formatDuration = (min: number | null) => {
  if (min === null) return "";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
};

// Dashboard card (VIP Cars Bars, Police, System Admin): trips going on now and trips finished today.
const AbasareTripsNowCard = ({ showBar = true }: { showBar?: boolean }) => {
  const [filter, setFilter] = useState<Filter>("all");

  const active = useQuery({
    queryKey: ["abasare-trips-summary", "active"],
    queryFn: () => tripsApi.list({ status: "active", per_page: 20 }),
    refetchInterval: 30_000,
  });
  const finished = useQuery({
    queryKey: ["abasare-trips-summary", "finished-today"],
    queryFn: () => tripsApi.list({ status: "finished", period: "today", per_page: 20 }),
    refetchInterval: 60_000,
  });

  const openTrips = (tab: "all" | "active" | "finished") => {
    sessionStorage.setItem("abasare_trips_initial_tab", tab);
    window.dispatchEvent(new CustomEvent("dashboard-navigate", { detail: "abasare-trips" }));
  };

  const activeTrips = active.data?.trips ?? [];
  const finishedTrips = finished.data?.trips ?? [];
  const activeTotal = active.data?.pagination.total ?? 0;
  const finishedTotal = finished.data?.pagination.total ?? 0;
  const rows: AbasareTrip[] =
    filter === "active" ? activeTrips : filter === "finished" ? finishedTrips : [...activeTrips, ...finishedTrips];
  const loading = active.isLoading || finished.isLoading;

  return (
    <div className="bg-white border border-[#e1e4e8] rounded-xl p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-[#2D3B45]">Abasare trips today</h2>
        <CustomDropdown
          widthClass="w-48"
          trigger={
            <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer">
              {FILTERS[filter]}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          }
          items={(Object.keys(FILTERS) as Filter[]).map((k) => ({ label: FILTERS[k], active: k === filter, onClick: () => setFilter(k) }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <button
          type="button"
          onClick={() => openTrips("active")}
          className="text-left rounded-lg bg-blue-50 hover:bg-blue-100 px-4 py-3 cursor-pointer transition-colors"
        >
          <p className="text-xs text-[#1b6296]">In progress now</p>
          <p className="text-lg font-semibold text-[#2478b8]">{activeTotal}</p>
        </button>
        <button
          type="button"
          onClick={() => openTrips("finished")}
          className="text-left rounded-lg bg-green-50 hover:bg-green-100 px-4 py-3 cursor-pointer transition-colors"
        >
          <p className="text-xs text-green-800">Finished today</p>
          <p className="text-lg font-semibold text-green-700">{finishedTotal}</p>
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full bg-slate-100" />
          ))}
        </div>
      ) : active.isError || finished.isError ? (
        <p className="text-xs text-red-600">Could not load trips. Please refresh the page.</p>
      ) : rows.length === 0 ? (
        <p className="text-[13px] text-[#59636C] py-4">
          {filter === "finished" ? "No trips finished today yet." : filter === "active" ? "No trip in progress right now." : "No trips today yet."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((t) => {
            const isActive = t.status === "active";
            return (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isActive ? "bg-[#2478b8]" : "bg-green-600"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#59636C] truncate">
                    {isActive ? "In progress" : `Finished · ${formatDuration(t.duration_minutes)}`}
                    {showBar && t.company?.name ? ` · ${t.company.name}` : ""}
                  </p>
                  <p className="text-[13px] text-[#2D3B45] truncate">
                    <span className="font-semibold">{t.driver?.name || "Driver"}</span>
                    {isActive ? " is driving " : " drove "}
                    <span className="font-semibold">{t.plate_number}</span>
                  </p>
                </div>
                <span className="hidden sm:block text-xs text-[#59636C] whitespace-nowrap">
                  {formatDistanceToNow(new Date(isActive ? t.started_at : t.finished_at || t.started_at), { addSuffix: true })}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <button type="button" onClick={() => openTrips("all")} className="mt-3 text-[13px] text-[#2478b8] hover:underline cursor-pointer">
        All trips
      </button>
    </div>
  );
};

export default AbasareTripsNowCard;
