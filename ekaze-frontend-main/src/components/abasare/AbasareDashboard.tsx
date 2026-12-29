import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ConsoleUsersIcon,
  ConsoleUserCheckIcon,
  ConsoleShieldUserIcon,
  ConsoleBuildingIcon,
} from "@/components/ui/ConsoleSidebarIcons";
import { DashboardStatCard, formatCompactNumber } from "@/components/common/DashboardStatCard";
import { TableTabs } from "@/components/common/TableTabs";
import { abasareApi, type AbasarePeriod, type AbasareScope } from "@/api/abasareService";

interface AbasareDashboardProps {
  scope: AbasareScope;
  title?: string;
  subtitle?: string;
  onOpenDrivers?: () => void;
  embedded?: boolean; // inside another dashboard page
}

const PERIOD_LABEL: Record<AbasarePeriod, string> = { today: "today", week: "this week", month: "this month" };

// Abasare street dashboard: Green (allowed) vs Red (blocked), blocks / transfers by Today, This Week, This Month.
const AbasareDashboard = ({ scope, onOpenDrivers, embedded = false }: AbasareDashboardProps) => {
  const [period, setPeriod] = useState<AbasarePeriod>("today");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["abasare-stats", scope, period],
    queryFn: () => abasareApi.stats(scope, period),
    refetchInterval: 60_000,
  });

  const periodText = PERIOD_LABEL[period];

  return (
    <div className={embedded ? "space-y-6 bg-white" : "space-y-6 bg-white p-2 min-h-screen"}>
      <TableTabs<AbasarePeriod>
        activeTab={period}
        onChange={setPeriod}
        tabs={[
          { key: "today", label: "Today" },
          { key: "week", label: "This Week" },
          { key: "month", label: "This Month" },
        ]}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-36 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : isError || !data ? (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="p-5">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-destructive" />
              <div>
                <h3 className="font-semibold text-sm text-destructive">Could not load the Abasare dashboard</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Please try refreshing the page.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <DashboardStatCard
              title="Abasare"
              value={formatCompactNumber(data.totals.drivers)}
              subtitle={`${data.totals.registered_in_period} registered ${periodText}`}
              meta="View all drivers"
              icon={ConsoleUsersIcon}
              onClick={onOpenDrivers}
            />
            <DashboardStatCard
              title="Allowed (Green)"
              value={formatCompactNumber(data.totals.allowed)}
              subtitle="Allowed to work now"
              meta={`${data.period_totals.unblocks} blocks lifted ${periodText}`}
              icon={ConsoleUserCheckIcon}
              onClick={onOpenDrivers}
            />
            <DashboardStatCard
              title="Blocked (Red)"
              value={formatCompactNumber(data.totals.blocked)}
              subtitle={`${data.totals.blocked_by_police} by Police · ${data.totals.blocked_by_bar} by Bar`}
              meta={`${data.period_totals.blocks} new blocks ${periodText}`}
              icon={ConsoleShieldUserIcon}
              onClick={onOpenDrivers}
            />
            {scope === "police" ? (
              <DashboardStatCard
                title="Bars"
                value={formatCompactNumber(data.totals.bars)}
                subtitle="VIP Cars companies"
                meta={`${data.period_totals.transfers} transfers ${periodText}`}
                icon={ConsoleBuildingIcon}
              />
            ) : (
              <DashboardStatCard
                title="Transfers"
                value={formatCompactNumber(data.period_totals.transfers)}
                subtitle={`Drivers moved ${periodText}`}
                meta="In or out of your Bar"
                icon={ConsoleBuildingIcon}
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-4">
            {scope === "police" && (
              <div className="bg-white border border-[#e1e4e8] rounded-xl shadow-2xs overflow-hidden">
                <p className="text-sm font-semibold text-slate-900 px-5 pt-4 pb-2">Bars</p>
                {data.bars.length === 0 ? (
                  <p className="text-xs text-slate-500 px-5 pb-5">No VIP Cars Bars yet.</p>
                ) : (
                  <Table>
                    <TableHeader className="bg-transparent border-b border-slate-200">
                      <TableRow className="hover:bg-transparent">
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Bar</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Abasare</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Green</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Red</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.bars.map((b) => (
                        <TableRow key={b.id} className="border-b border-slate-200 hover:bg-slate-50">
                          <TableCell className="py-2.5 text-xs font-semibold text-slate-900">{b.name}</TableCell>
                          <TableCell className="py-2.5 text-xs text-slate-700">{b.drivers}</TableCell>
                          <TableCell className="py-2.5 text-xs font-semibold text-green-700">{b.allowed}</TableCell>
                          <TableCell className="py-2.5 text-xs font-semibold text-red-700">{b.blocked}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default AbasareDashboard;
