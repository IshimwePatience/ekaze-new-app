import { useQuery } from "@tanstack/react-query";
import { format, subDays, isSameDay } from "date-fns";
import { tripsApi } from "@/api/abasareService";

// Side panel next to the trips list: trips per day for the last 7 days (bars) and a short "Today" note.
// The server already limits the trips to what this person may see (own / Bar / all).
export const TripsWeekChart = ({ own, activeCount, finishedCount }: { own: boolean; activeCount: number; finishedCount: number }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["abasare-trips-summary", own, "week-chart"],
    queryFn: () => tripsApi.list({ period: "month", per_page: 100 }),
    refetchInterval: 60_000,
  });

  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => subDays(today, 6 - i));
  const trips = data?.trips ?? [];
  const counts = days.map((d) => trips.filter((t) => isSameDay(new Date(t.started_at), d)).length);
  const max = Math.max(1, ...counts);
  const weekTotal = counts.reduce((a, b) => a + b, 0);

  return (
    <div className="bg-white border border-[#e1e4e8] rounded-xl shadow-2xs overflow-hidden">
      <div className="p-5">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h3 className="text-base font-semibold text-[#2D3B45]">Trips per day</h3>
          <span className="text-xs text-[#59636C]">{weekTotal} in 7 days</span>
        </div>
        <div className="h-36 flex items-end gap-2">
          {days.map((d, i) => {
            const isToday = i === days.length - 1;
            const h = isLoading ? 8 : Math.max(4, Math.round((counts[i] / max) * 100));
            return (
              <div key={i} className="flex-1 flex flex-col items-center justify-end h-full" title={`${format(d, "EEE d MMM")}: ${counts[i]} trips`}>
                <span className="text-[10px] text-[#59636C] mb-1">{isLoading ? "" : counts[i] || ""}</span>
                <div
                  className={`w-full rounded-t-[3px] transition-all ${isToday ? "bg-[#2478b8]" : "bg-[#8d9bb0]"} ${isLoading ? "animate-pulse" : ""}`}
                  style={{ height: `${h}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex gap-2 mt-1.5">
          {days.map((d, i) => (
            <span key={i} className="flex-1 text-center text-[10px] text-[#59636C]">
              {i === days.length - 1 ? "Today" : format(d, "EEE")}
            </span>
          ))}
        </div>
      </div>
      <div className="bg-[#3d4a5c] text-white px-5 py-4">
        <p className="text-[11px] mb-1 text-white/70" style={{ color: "rgba(255,255,255,0.7)" }}>Today</p>
        <p className="text-[13px] leading-5 text-white" style={{ color: "#ffffff" }}>
          {activeCount === 0 && finishedCount === 0
            ? own
              ? "No trips today yet."
              : "No trips today yet."
            : `${activeCount} ${activeCount === 1 ? "trip" : "trips"} in progress and ${finishedCount} finished${own ? "" : " today"}.`}
        </p>
      </div>
    </div>
  );
};
