import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Check, ChevronDown, History } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { abasareApi, mediaUrl, type AbasareDriver } from "@/api/abasareService";
import { blockedByLabel, blockedUntilLabel } from "./WorkStatusBadge";
import { useAbasareActions } from "./useAbasareActions";

type Filter = "all" | "police" | "company";
const FILTERS: Record<Filter, string> = { all: "Everything", police: "Blocked by Police", company: "Blocked by Bar" };

const toModal = (d: AbasareDriver) => ({
  id: d.id,
  name: d.name,
  national_id: d.national_id,
  driving_licence_number: d.driving_licence_number,
  company: d.company,
});

// VIP Bars: drivers that need attention (blocked, Red), with History and Lift block.
const AbasareAttentionCard = () => {
  const [filter, setFilter] = useState<Filter>("all");
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["abasare-bar-attention"],
    queryFn: () => abasareApi.barDrivers({ status: "blocked", per_page: 50 }),
  });
  const { data: stats } = useQuery({
    queryKey: ["abasare-stats", "bar", "attention"],
    queryFn: () => abasareApi.stats("bar", "month"),
  });
  const actions = useAbasareActions("bar", () => {
    queryClient.invalidateQueries({ queryKey: ["abasare-bar-attention"] });
    queryClient.invalidateQueries({ queryKey: ["abasare-stats"] });
    queryClient.invalidateQueries({ queryKey: ["abasare-bar-updates"] });
  });

  const drivers = (data?.drivers ?? []).filter((d) => filter === "all" || d.blocked_by_role === filter);

  return (
    <div className="bg-white border border-[#e1e4e8] rounded-xl p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-[#2D3B45]">Items that need your attention</h2>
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

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="text-xs text-[#59636C]">Abasare</p>
            <p className="text-lg font-semibold text-[#2D3B45]">{stats.totals.drivers}</p>
            <p className="text-[11px] text-[#59636C]">{stats.totals.registered_in_period} registered this month</p>
          </div>
          <div className="rounded-lg bg-green-50 px-4 py-3">
            <p className="text-xs text-green-800">Allowed (Green)</p>
            <p className="text-lg font-semibold text-green-700">{stats.totals.allowed}</p>
            <p className="text-[11px] text-[#59636C]">Allowed to work now</p>
          </div>
          <div className="rounded-lg bg-red-50 px-4 py-3">
            <p className="text-xs text-red-800">Blocked (Red)</p>
            <p className="text-lg font-semibold text-red-700">{stats.totals.blocked}</p>
            <p className="text-[11px] text-[#59636C]">
              {stats.totals.blocked_by_police} by Police · {stats.totals.blocked_by_bar} by Bar
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full bg-slate-100" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-xs text-red-600">Could not load. Please refresh the page.</p>
      ) : drivers.length === 0 ? (
        <p className="text-[13px] text-[#59636C] py-4">Nothing needs your attention. All your Abasare are allowed to work (Green).</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {drivers.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3">
              <Avatar className="h-9 w-9 border border-slate-200 shrink-0">
                <AvatarImage src={mediaUrl(d.profile_photo) || undefined} />
                <AvatarFallback className="text-xs font-semibold bg-blue-50 text-[#2478b8]">{d.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#59636C] truncate">
                  <span className="inline-block w-2 h-2 rounded-full bg-red-600 mr-1.5" />
                  Red · {blockedUntilLabel(d.blocked_until)}
                  {d.block_reason ? ` · ${d.block_reason}` : ""}
                </p>
                <p className="text-[13px] text-[#2D3B45]">
                  <span className="font-semibold">{d.name}</span> was blocked by {blockedByLabel(d.blocked_by_role)}.
                </p>
              </div>
              <span className="hidden sm:block text-xs text-[#59636C] whitespace-nowrap">
                {d.blocked_at ? formatDistanceToNow(new Date(d.blocked_at), { addSuffix: true }) : ""}
              </span>
              <button
                title="Block & transfer history"
                onClick={() => actions.openHistory(toModal(d))}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <History className="w-4 h-4" />
              </button>
              <button
                title={d.blocked_by_role === "company" ? "Lift block" : "Only Police can lift this block"}
                disabled={d.blocked_by_role !== "company"}
                onClick={() => actions.openUnblock(toModal(d))}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {actions.modals}
    </div>
  );
};

export default AbasareAttentionCard;
