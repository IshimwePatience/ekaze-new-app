import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Check, ChevronDown, Eye } from "lucide-react";
import { toast } from "sonner";
import { TripCharacter } from "./TripCharacter";
import { TripsWeekChart } from "./TripsWeekChart";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { tripsApi, type AbasareTrip } from "@/api/abasareService";

type Filter = "all" | "active" | "finished";

const formatDuration = (min: number | null) => {
  if (min === null) return "";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
};

const CarIcon = () => (
  <svg viewBox="0 0 24 24" className="inline-block w-3.5 h-3.5 mr-1 -mt-0.5" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M5 17h14M6 17v2M18 17v2M4 13l2-6h12l2 6v4H4z" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Clean list of trips (like a to-do list): in progress first, then finished ones.
// own = a VIP driver's own trips (recent ones); otherwise trips of today (Bar / Police / Admin; the server limits a Bar to its drivers).
const AbasareTripsNowCard = ({ showBar = true, own = false }: { showBar?: boolean; own?: boolean }) => {
  const [filter, setFilter] = useState<Filter>("all");
  const [finishingId, setFinishingId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const FILTERS: Record<Filter, string> = { all: "Everything", active: "In progress", finished: own ? "Finished" : "Finished today" };

  const active = useQuery({
    queryKey: ["abasare-trips-summary", own, "active"],
    queryFn: () => tripsApi.list({ status: "active", per_page: 10 }),
    refetchInterval: 30_000,
  });
  const finished = useQuery({
    queryKey: ["abasare-trips-summary", own, "finished"],
    queryFn: () => tripsApi.list({ status: "finished", period: own ? undefined : "today", per_page: own ? 5 : 10 }),
    refetchInterval: 60_000,
  });

  const openTrips = (tab: Filter) => {
    sessionStorage.setItem("abasare_trips_initial_tab", tab);
    const target = own ? "my-trips" : "abasare-trips";
    if (own) localStorage.setItem("worker_active_tab", target);
    window.dispatchEvent(new CustomEvent(own ? "worker-navigate" : "dashboard-navigate", { detail: target }));
  };

  const finishTrip = async (id: number) => {
    setFinishingId(id);
    try {
      await tripsApi.finish(id);
      toast.success("Trip finished.");
      queryClient.invalidateQueries({ queryKey: ["abasare-trips-summary"] });
      queryClient.invalidateQueries({ queryKey: ["abasare-trips"] });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not finish the trip. Try again.");
    } finally {
      setFinishingId(null);
    }
  };

  const activeTrips = active.data?.trips ?? [];
  const finishedTrips = finished.data?.trips ?? [];
  const rows: AbasareTrip[] =
    filter === "active" ? activeTrips : filter === "finished" ? finishedTrips : [...activeTrips, ...finishedTrips];
  const loading = active.isLoading || finished.isLoading;

  const iconBtn =
    "h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
    <div className="lg:col-span-2 bg-white border border-[#e1e4e8] rounded-xl p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-base font-semibold text-[#2D3B45]">{own ? "Your trips" : "Trips in progress and finished today"}</h2>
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

      {loading ? (
        <div className="space-y-3 py-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full bg-slate-100" />
          ))}
        </div>
      ) : active.isError || finished.isError ? (
        <p className="text-xs text-red-600 py-4">Could not load trips. Please refresh the page.</p>
      ) : rows.length === 0 ? (
        <p className="text-[13px] text-[#59636C] py-4">
          {filter === "active"
            ? "No trip in progress right now."
            : own
              ? "No trips yet. Trips you start in the Ekaze mobile app appear here."
              : filter === "finished"
                ? "No trips finished today yet."
                : "No trips today yet."}
        </p>
      ) : (
        <ul>
          {rows.map((t) => {
            const isActive = t.status === "active";
            const name = t.driver?.name || "Driver";
            const when = isActive ? t.started_at : t.finished_at || t.started_at;
            return (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <TripCharacter id={t.id} active={isActive} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#59636C] truncate">
                    <CarIcon />
                    {t.plate_number}
                    {" · "}
                    {isActive ? "In progress" : `Finished · ${formatDuration(t.duration_minutes)}`}
                    {showBar && !own && t.company?.name ? ` · ${t.company.name}` : ""}
                  </p>
                  <p className="text-[13px] text-[#2D3B45] truncate">
                    {own ? (
                      isActive ? "Your trip is in progress." : "You finished this trip."
                    ) : (
                      <>
                        <span className="font-semibold">{name}</span> {isActive ? "is driving a client." : "finished a trip."}
                      </>
                    )}
                  </p>
                </div>
                <span className="hidden sm:block text-xs text-[#59636C] whitespace-nowrap">
                  {formatDistanceToNow(new Date(when), { addSuffix: true })}
                </span>
                <button title="Open in trips" onClick={() => openTrips(isActive ? "active" : "finished")} className={iconBtn}>
                  <Eye className="w-4 h-4" />
                </button>
                {own && (
                  <button
                    title={isActive ? "Finish trip" : "Finished"}
                    disabled={!isActive || finishingId === t.id}
                    onClick={() => finishTrip(t.id)}
                    className={iconBtn}
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <button type="button" onClick={() => openTrips("all")} className="mt-2 text-[13px] text-[#2478b8] hover:underline cursor-pointer">
        All trips
      </button>
    </div>
    <TripsWeekChart own={own} activeCount={active.data?.pagination.total ?? 0} finishedCount={finished.data?.pagination.total ?? 0} />
    </div>
  );
};

export default AbasareTripsNowCard;
