import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertCircle, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { TableTabs } from "@/components/common/TableTabs";
import { StudioFilterBar } from "@/components/common/StudioFilterBar";
import { YouTubeStudioPagination } from "@/components/common/YouTubeStudioPagination";
import { DefaultAvatarSVG } from "@/components/common/DefaultAvatarSVG";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { abasareApi, type AbasareDriver } from "@/api/abasareService";
import { WorkStatusBadge, blockedByLabel, blockedUntilLabel } from "./WorkStatusBadge";
import { useAbasareActions } from "./useAbasareActions";

type StatusTab = "all" | "allowed" | "blocked";

// Police view: every Abasare (VIP Cars) driver, Green = allowed, Red = blocked.
const AbasareDriversTable = () => {
  const [tab, setTab] = useState<StatusTab>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [barFilter, setBarFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["abasare-drivers", tab, debounced, barFilter, page, perPage],
    queryFn: () =>
      abasareApi.listDrivers({
        status: tab === "all" ? undefined : tab,
        search: debounced || undefined,
        company_id: barFilter === "all" ? undefined : barFilter,
        page,
        per_page: perPage,
      }),
  });

  const { data: bars = [] } = useQuery({
    queryKey: ["abasare-bars"],
    queryFn: () => abasareApi.bars("police"),
  });

  const actions = useAbasareActions("police", () => refetch());
  const drivers = data?.drivers || [];
  const counts = data?.counts;
  const hasFilters = Boolean(debounced) || barFilter !== "all";

  const clearAll = () => {
    setSearch("");
    setBarFilter("all");
    setPage(1);
  };

  const rowItems = (d: AbasareDriver) => [
    { label: "View History", onClick: () => actions.openHistory(d) },
    d.work_status === "blocked"
      ? { label: "Lift Block", onClick: () => actions.openUnblock(d) }
      : { label: "Block Driver", onClick: () => actions.openBlock(d) },
    ...(d.work_status === "blocked" ? [] : [{ label: "Transfer to Another Bar", onClick: () => actions.openTransfer(d) }]),
  ];

  return (
    <div className="w-full bg-white space-y-0">
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb title="Abasare Drivers" />
      </div>

      <div className="w-full bg-white border-t border-slate-200">
        <TableTabs<StatusTab>
          activeTab={tab}
          onChange={(t) => {
            setTab(t);
            setPage(1);
          }}
          tabs={[
            { key: "all", label: "All", count: counts?.all || undefined },
            { key: "allowed", label: "Allowed", count: counts?.allowed || undefined },
            { key: "blocked", label: "Blocked", count: counts?.blocked || undefined },
          ]}
        />

        <StudioFilterBar
          categories={[
            {
              id: "bar",
              label: "Bar",
              searchable: true,
              options: [{ value: "all", label: "All Bars" }, ...bars.map((b) => ({ value: String(b.id), label: b.name }))],
            },
          ]}
          activeFilters={{ bar: barFilter }}
          onFilterChange={(_, val) => {
            setBarFilter(val);
            setPage(1);
          }}
          searchTerm={search}
          searchPlaceholder="Search by name, phone, National ID, licence or Bar..."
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
            <h3 className="text-sm font-semibold text-slate-900">Error loading Abasare drivers</h3>
            <p className="text-xs text-slate-500 mt-1">Please try refreshing the page.</p>
          </div>
        ) : drivers.length === 0 ? (
          <CharacterIllustration
            type="workers"
            title={tab === "blocked" ? "No blocked drivers" : "No Abasare drivers found"}
            description={hasFilters ? "No drivers match your search and filter criteria." : "Abasare drivers registered by Bars appear here."}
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
            <Table className="w-full min-w-[900px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans pl-2">Driver</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Bar</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Driving Licence</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">National ID</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Contact</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">
                    {tab === "blocked" ? "Blocked Until" : "Date Registered"}
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans text-right pr-2">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drivers.map((d) => (
                  <TableRow key={d.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                    <TableCell className="py-3 pl-2">
                      <button type="button" onClick={() => actions.openHistory(d)} className="flex items-center gap-3 cursor-pointer text-left">
                        <Avatar className="h-8 w-8 border border-slate-200">
                          <AvatarImage src={d.profile_photo || undefined} />
                          <AvatarFallback className="p-0 bg-transparent border-none">
                            <DefaultAvatarSVG className="w-full h-full" />
                          </AvatarFallback>
                        </Avatar>
                        <p className="text-xs font-semibold text-slate-900 font-sans">{d.name}</p>
                      </button>
                    </TableCell>
                    <TableCell className="py-3">
                      <WorkStatusBadge status={d.work_status} />
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{d.company?.name || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{d.driving_licence_number || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{d.national_id || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{d.phone || "—"}</TableCell>
                    <TableCell className="py-3 whitespace-nowrap text-xs text-slate-700 font-sans">
                      {d.work_status === "blocked" ? (
                        <div>
                          <div>{blockedUntilLabel(d.blocked_until)}</div>
                          <div className="text-[11px] text-slate-500">By {blockedByLabel(d.blocked_by_role)}</div>
                        </div>
                      ) : (
                        format(new Date(d.created_at), "MMM dd, yyyy 'at' hh:mm a")
                      )}
                    </TableCell>
                    <TableCell className="text-right pr-2 py-3">
                      <CustomDropdown
                        widthClass="w-52"
                        trigger={
                          <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        }
                        items={rowItems(d)}
                      />
                    </TableCell>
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

      {actions.modals}
    </div>
  );
};

export default AbasareDriversTable;
