import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeftRight, Ban, CheckCircle2, ChevronDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { abasareApi, type AbasareLog } from "@/api/abasareService";
import { blockedByLabel, blockedUntilLabel } from "./WorkStatusBadge";

type Filter = "all" | "block" | "unblock" | "transfer";
const FILTERS: Record<Filter, string> = { all: "All activity", block: "Blocks", unblock: "Lifted blocks", transfer: "Transfers" };

const ICONS = { block: Ban, unblock: CheckCircle2, transfer: ArrowLeftRight };

const describe = (l: AbasareLog) => {
  const who = `${blockedByLabel(l.by_role)}${l.by_name ? ` (${l.by_name})` : ""}`;
  if (l.action === "block") return { title: `Blocked by ${who}`, detail: `${blockedUntilLabel(l.blocked_until)}${l.reason ? ` · ${l.reason}` : ""}` };
  if (l.action === "unblock") return { title: `Block lifted by ${who}`, detail: l.reason || "" };
  return {
    title: `Transferred by ${who}`,
    detail: `${l.from_company?.name || "—"} → ${l.to_company?.name || "—"}${l.reason ? ` · ${l.reason}` : ""}`,
  };
};

// VIP Bars: latest block / lift / transfer updates of their Abasare.
const AbasareUpdatesCard = ({ onOpenDrivers }: { onOpenDrivers?: () => void }) => {
  const [filter, setFilter] = useState<Filter>("all");
  const { data, isLoading, isError } = useQuery({
    queryKey: ["abasare-bar-updates"],
    queryFn: () => abasareApi.stats("bar", "month"),
  });
  const logs = (data?.recent_activity ?? []).filter((l) => filter === "all" || l.action === filter);

  return (
    <div className="bg-white border border-[#e1e4e8] rounded-xl p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-base font-semibold text-[#2D3B45]">Follow the latest updates</h2>
        <CustomDropdown
          widthClass="w-44"
          trigger={
            <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer">
              {FILTERS[filter]}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          }
          items={(Object.keys(FILTERS) as Filter[]).map((k) => ({ label: FILTERS[k], active: k === filter, onClick: () => setFilter(k) }))}
        />
      </div>

      {data && (
        <p className="text-xs text-[#59636C] mb-3">
          This month: {data.period_totals.blocks} new blocks · {data.period_totals.unblocks} blocks lifted ·{" "}
          {data.period_totals.transfers} transfers
        </p>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full bg-slate-100" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-xs text-red-600">Could not load. Please refresh the page.</p>
      ) : logs.length === 0 ? (
        <p className="text-[13px] text-[#59636C] py-4">No updates yet.</p>
      ) : (
        <ol className="relative">
          {logs.map((l, i) => {
            const Icon = ICONS[l.action] ?? CheckCircle2;
            const { title, detail } = describe(l);
            return (
              <li key={l.id} className="relative flex gap-3 pb-4">
                {i < logs.length - 1 && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-slate-200" />}
                <span className="relative z-10 h-7 w-7 shrink-0 rounded-full bg-slate-100 text-slate-600 inline-flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-[#2D3B45]">
                    <span className="font-semibold">{l.driver?.name || "Driver"}</span> · {title}
                  </p>
                  {detail && <p className="text-xs text-[#59636C] mt-0.5">{detail}</p>}
                </div>
                <span className="text-xs text-[#59636C] whitespace-nowrap">
                  {formatDistanceToNow(new Date(l.created_at), { addSuffix: true })}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {onOpenDrivers && (
        <button onClick={onOpenDrivers} className="text-xs text-[#2478b8] hover:underline font-medium cursor-pointer">
          All drivers
        </button>
      )}
    </div>
  );
};

export default AbasareUpdatesCard;
