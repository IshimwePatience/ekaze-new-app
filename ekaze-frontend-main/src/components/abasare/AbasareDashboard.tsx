import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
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
import { abasareApi, type AbasareLog, type AbasarePeriod, type AbasareScope } from "@/api/abasareService";
import { blockedByLabel, blockedUntilLabel } from "./WorkStatusBadge";

interface AbasareDashboardProps {
  scope: AbasareScope;
  title?: string;
  subtitle?: string;
  onOpenDrivers?: () => void;
  embedded?: boolean; // inside another dashboard page
}

const PERIOD_LABEL: Record<AbasarePeriod, string> = { today: "today", week: "this week", month: "this month" };

const activityText = (l: AbasareLog) => {
  if (l.action === "block") return `Blocked by ${blockedByLabel(l.by_role)} · ${blockedUntilLabel(l.blocked_until)}`;
  if (l.action === "unblock") return `Block lifted by ${blockedByLabel(l.by_role)}`;
  return `Transferred ${l.from_company ? `from ${l.from_company.name} ` : ""}to ${l.to_company?.name || "another Bar"}`;
};

// Abasare street dashboard: Green (allowed) vs Red (blocked), blocks / transfers by Today, This Week, This Month.
const AbasareDashboard = ({ scope, title, subtitle, onOpenDrivers, embedded = false }: AbasareDashboardProps) => {
  const [period, setPeriod] = useState<AbasarePeriod>("today");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["abasare-stats", scope, period],
    queryFn: () => abasareApi.stats(scope, period),
    refetchInterval: 60_000,
  });

  const periodText = PERIOD_LABEL[period];

  return (
    <div className={embedded ? "space-y-6 bg-white" : "space-y-6 bg-white p-2 min-h-screen"}>
      <div className="bg-white border border-[#e1e4e8] rounded-xl p-6 shadow-2xs">
        <p className="text-xs text-[#59636C] font-normal">{subtitle || "Abasare (VIP Cars drivers)"}</p>
        <h1 className="text-2xl font-normal text-[#2D3B45] tracking-tight mt-1">{title || "Abasare in the streets"}</h1>
        <div className="flex items-center gap-4 mt-3 text-[13px] text-[#59636C]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Green: allowed to work as Umusare
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Red: blocked
          </span>
        </div>
      </div>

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

          <div className="bg-white border border-[#e1e4e8] rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Street activity {periodText}</p>
                <p className="text-xs text-slate-500">{period === "today" ? "By hour" : "By day"}: blocks, lifted blocks, transfers and new drivers</p>
              </div>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.series}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
                  <XAxis dataKey="label" className="text-xs" tick={{ fontSize: 11 }} interval={period === "today" ? 2 : 0} />
                  <YAxis className="text-xs" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="blocks" name="Blocked" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="unblocks" name="Block lifted" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="transfers" name="Transfers" fill="#2478b8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="registered" name="New drivers" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={`grid grid-cols-1 ${scope === "police" ? "lg:grid-cols-2" : ""} gap-4`}>
            <div className="bg-white border border-[#e1e4e8] rounded-xl shadow-2xs overflow-hidden">
              <p className="text-sm font-semibold text-slate-900 px-5 pt-4 pb-2">Latest activity</p>
              {data.recent_activity.length === 0 ? (
                <p className="text-xs text-slate-500 px-5 pb-5">No blocks or transfers yet.</p>
              ) : (
                <Table>
                  <TableHeader className="bg-transparent border-b border-slate-200">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="text-xs font-semibold text-slate-900 font-sans">Driver</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-900 font-sans">What happened</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">When</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recent_activity.map((l) => (
                      <TableRow key={l.id} className="border-b border-slate-200 hover:bg-slate-50">
                        <TableCell className="py-2.5 text-xs font-semibold text-slate-900">{l.driver?.name || "—"}</TableCell>
                        <TableCell className="py-2.5 text-xs">
                          <span className={l.action === "block" ? "text-red-700 font-medium" : l.action === "unblock" ? "text-green-700 font-medium" : "text-slate-700"}>
                            {activityText(l)}
                          </span>
                          {l.reason && <div className="text-[11px] text-slate-500">{l.reason}</div>}
                        </TableCell>
                        <TableCell className="py-2.5 text-xs text-slate-600 whitespace-nowrap">{format(new Date(l.created_at), "MMM dd, hh:mm a")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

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
