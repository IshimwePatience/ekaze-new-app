import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { TableTabs } from "@/components/common/TableTabs";
import { StudioFilterBar } from "@/components/common/StudioFilterBar";
import { YouTubeStudioPagination } from "@/components/common/YouTubeStudioPagination";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { tripsApi } from "@/api/abasareService";
import { PlatePhoto } from "./PlatePhoto";

type TripTab = "all" | "active" | "finished";

const formatDuration = (min: number | null) => {
  if (min === null) return "—";
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
};

// Trips recorded by Abasare drivers in the mobile app (Police, Police Admin, System Admin, VIP Cars Bars).
// own = a driver's own trips; bar = a VIP Cars Bar's drivers (the server limits both).
const AbasareTripsTable = ({ own = false, bar = false }: { own?: boolean; bar?: boolean }) => {
  const initialTab = (sessionStorage.getItem("abasare_trips_initial_tab") as TripTab | null) || "all";
  const [tab, setTab] = useState<TripTab>(initialTab);
  const [period, setPeriod] = useState("all");
  const [barId, setBarId] = useState("all");
  const [finishingId, setFinishingId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const showBar = !own && !bar;

  useEffect(() => {
    sessionStorage.removeItem("abasare_trips_initial_tab");
  }, []);

  const { data: bars } = useQuery({
    queryKey: ["abasare-trip-bars"],
    queryFn: tripsApi.bars,
    enabled: showBar,
    staleTime: 5 * 60_000,
  });

  const finishTrip = async (id: number) => {
    setFinishingId(id);
    try {
      await tripsApi.finish(id);
      toast.success("Trip finished.");
      queryClient.invalidateQueries({ queryKey: ["abasare-trips"] });
      queryClient.invalidateQueries({ queryKey: ["abasare-trips-summary"] });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not finish the trip. Try again.");
    } finally {
      setFinishingId(null);
    }
  };
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["abasare-trips", own, bar, tab, period, barId, debounced, page, perPage],
    queryFn: () =>
      tripsApi.list({
        status: tab === "all" ? undefined : tab,
        period: period === "all" ? undefined : period,
        company_id: showBar && barId !== "all" ? barId : undefined,
        search: debounced || undefined,
        page,
        per_page: perPage,
      }),
    refetchInterval: 30_000,
  });

  const trips = data?.trips || [];
  const hasFilters = Boolean(debounced) || period !== "all" || barId !== "all";
  const clearAll = () => {
    setSearch("");
    setPeriod("all");
    setBarId("all");
    setPage(1);
  };

  return (
    <div className="w-full bg-white space-y-0">
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb title={own ? "My Trips" : bar ? "Trips by your Abasare" : "Abasare Trips"} />
      </div>

      <div className="w-full bg-white border-t border-slate-200">
        <TableTabs<TripTab>
          activeTab={tab}
          onChange={(t) => {
            setTab(t);
            setPage(1);
          }}
          tabs={[
            { key: "all", label: "All" },
            { key: "active", label: "In Progress" },
            { key: "finished", label: "Finished" },
          ]}
        />

        <StudioFilterBar
          categories={[
            {
              id: "period",
              label: "Period",
              options: [
                { value: "all", label: "All time" },
                { value: "today", label: "Today" },
                { value: "week", label: "This Week" },
                { value: "month", label: "This Month" },
              ],
            },
            ...(showBar
              ? [
                  {
                    id: "bar",
                    label: "VIP company (Bar)",
                    options: [{ value: "all", label: "All Bars" }, ...(bars || []).map((b) => ({ value: String(b.id), label: b.name }))],
                  },
                ]
              : []),
          ]}
          activeFilters={{ period, bar: barId }}
          onFilterChange={(id, val) => {
            if (id === "bar") setBarId(val);
            else setPeriod(val);
            setPage(1);
          }}
          searchTerm={search}
          searchPlaceholder={own ? "Search by plate or client phone..." : "Search by plate number, driver name, licence or client phone..."}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onClearAll={clearAll}
        />

        {isLoading ? (
          <div className="py-6 space-y-3">
            <Skeleton className="h-9 w-full rounded-none" />
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-none" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">Error loading trips</h3>
            <p className="text-xs text-slate-500 mt-1">Please try refreshing the page.</p>
          </div>
        ) : trips.length === 0 ? (
          <CharacterIllustration
            type="requests"
            title="No trips found"
            description={hasFilters ? "No trips match your search and filter criteria." : own ? "Trips you start in the Ekaze mobile app appear here." : "Trips started by Abasare drivers in the mobile app appear here."}
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={clearAll} className="rounded-lg border-slate-300 font-medium text-xs h-9 cursor-pointer">
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[980px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans pl-2">Plate</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Photo</TableHead>
                  {!own && <TableHead className="text-xs font-semibold text-slate-900 font-sans">Driver</TableHead>}
                  {showBar && <TableHead className="text-xs font-semibold text-slate-900 font-sans">VIP company (Bar)</TableHead>}
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Client Phone</TableHead>
                  {!bar && <TableHead className="text-xs font-semibold text-slate-900 font-sans">Trip Code</TableHead>}
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">Started</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">Finished</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trips.map((t) => (
                  <TableRow key={t.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                    <TableCell className="py-3 pl-2 text-xs font-semibold text-slate-900 font-sans">{t.plate_number}</TableCell>
                    <TableCell className="py-3">
                      <PlatePhoto path={t.plate_photo} alt={t.plate_number} />
                    </TableCell>
                    {!own && (
                      <TableCell className="py-3 text-xs font-sans">
                        <div className="font-semibold text-slate-900">{t.driver?.name || "—"}</div>
                        {t.driver?.driving_licence_number && <div className="text-[11px] text-slate-500">Licence: {t.driver.driving_licence_number}</div>}
                      </TableCell>
                    )}
                    {showBar && <TableCell className="py-3 text-xs text-slate-700 font-sans">{t.company?.name || "—"}</TableCell>}
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{t.client_phone}</TableCell>
                    {!bar && <TableCell className="py-3 text-xs text-slate-700 font-sans">{t.client_otp || "—"}</TableCell>}
                    <TableCell className="py-3 text-xs text-slate-700 font-sans whitespace-nowrap">{format(new Date(t.started_at), "MMM dd, yyyy 'at' hh:mm a")}</TableCell>
                    <TableCell className="py-3 text-xs font-sans whitespace-nowrap">
                      {t.status === "active" && own ? (
                        <Button
                          size="sm"
                          disabled={finishingId === t.id}
                          onClick={() => finishTrip(t.id)}
                          className="h-8 rounded-lg bg-[#2478b8] hover:bg-[#1b6296] text-white text-xs font-semibold cursor-pointer"
                        >
                          {finishingId === t.id ? "Finishing..." : "Finish trip"}
                        </Button>
                      ) : t.status === "active" ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#1b6296]">
                          <span className="w-2 h-2 rounded-full bg-[#2478b8]" />
                          In progress
                        </span>
                      ) : (
                        <span className="text-slate-700">{t.finished_at ? format(new Date(t.finished_at), "MMM dd, yyyy 'at' hh:mm a") : "—"}</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{formatDuration(t.duration_minutes)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {data?.pagination && data.pagination.total > 0 && (
          <YouTubeStudioPagination
            currentPage={data.pagination.current_page}
            lastPage={data.pagination.last_page}
            perPage={perPage}
            total={data.pagination.total}
            onPageChange={setPage}
            onPerPageChange={(v) => {
              setPerPage(v);
              setPage(1);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default AbasareTripsTable;
