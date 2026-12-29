import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { WorkStatusBadge } from "./WorkStatusBadge";

type PeriodTab = "today" | "week" | "month" | "all";

// Quick reports made by police officers in the mobile app; every police officer sees them.
const StreetReportsTable = () => {
  const [tab, setTab] = useState<PeriodTab>("today");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["street-reports", tab, debounced, page, perPage],
    queryFn: () =>
      tripsApi.streetReports({
        period: tab === "all" ? undefined : tab,
        search: debounced || undefined,
        page,
        per_page: perPage,
      }),
    refetchInterval: 30_000,
  });

  const reports = data?.reports || [];

  return (
    <div className="w-full bg-white space-y-0">
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb title="Street Reports" />
      </div>

      <div className="w-full bg-white border-t border-slate-200">
        <TableTabs<PeriodTab>
          activeTab={tab}
          onChange={(t) => {
            setTab(t);
            setPage(1);
          }}
          tabs={[
            { key: "today", label: "Today" },
            { key: "week", label: "This Week" },
            { key: "month", label: "This Month" },
            { key: "all", label: "All" },
          ]}
        />

        <StudioFilterBar
          categories={[]}
          searchTerm={search}
          searchPlaceholder="Search by plate, place, note or officer..."
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          onClearAll={() => setSearch("")}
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
            <h3 className="text-sm font-semibold text-slate-900">Error loading street reports</h3>
            <p className="text-xs text-slate-500 mt-1">Please try refreshing the page.</p>
          </div>
        ) : reports.length === 0 ? (
          <CharacterIllustration
            type="incidents"
            title="No street reports"
            description={debounced ? "No reports match your search." : "Cars reported by police in the mobile app appear here."}
            action={
              debounced ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")} className="rounded-lg border-slate-300 font-medium text-xs h-9 cursor-pointer">
                  Clear search
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[900px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans pl-2">Plate</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Photo</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Note</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Place</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Driver on Trip</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Reported By</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((r) => (
                  <TableRow key={r.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                    <TableCell className="py-3 pl-2 text-xs font-semibold text-slate-900 font-sans">{r.plate_number || "—"}</TableCell>
                    <TableCell className="py-3">
                      <PlatePhoto path={r.photo} alt={r.plate_number || "Reported car"} />
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans max-w-[240px]">{r.note || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">
                      {r.location || "—"}
                      {r.coordinates && (
                        <a
                          href={`https://www.google.com/maps?q=${r.coordinates.lat},${r.coordinates.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-[11px] text-[#2478b8] hover:underline"
                        >
                          Open map
                        </a>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-xs font-sans">
                      {r.driver ? (
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-900">{r.driver.name}</div>
                          <div className="text-[11px] text-slate-500">{r.driver.company?.name || "—"}</div>
                          <WorkStatusBadge status={r.driver.work_status} />
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{r.reported_by?.name || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans whitespace-nowrap">{format(new Date(r.created_at), "MMM dd, yyyy 'at' hh:mm a")}</TableCell>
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

export default StreetReportsTable;
