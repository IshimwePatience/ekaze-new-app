import React from "react";
import type { LucideIcon } from "lucide-react";

/**
 * Formats numbers using K (thousands) and M (millions) for compact KPI display.
 */
export function formatCompactNumber(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : Number(value || 0);
  if (!Number.isFinite(num)) return "0";
  const abs = Math.abs(num);
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return Math.round(num).toLocaleString();
}

export interface DashboardStatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  meta?: string;
  icon: LucideIcon;
  onClick?: () => void;
}

export const DashboardStatCard: React.FC<DashboardStatCardProps> = ({
  title,
  value,
  subtitle,
  meta,
  icon: Icon,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white border border-slate-200 hover:border-[#2478b8]/50 hover:shadow-xs rounded-xl p-4 flex flex-col justify-between transition-all cursor-pointer group"
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <span className="text-xs font-medium text-slate-600 group-hover:text-[#2478b8] transition-colors truncate">
          {title}
        </span>
        <Icon className="w-4 h-4 text-[#2478b8] shrink-0" />
      </div>

      <div className="mt-2.5 text-[26px] leading-tight font-semibold text-slate-900 tracking-tight">
        {value}
      </div>

      <div className="mt-2">
        <div className="text-xs font-medium text-slate-700 leading-snug">{subtitle}</div>
        {meta && <div className="text-[11px] text-slate-400 mt-0.5">{meta}</div>}
      </div>
    </button>
  );
};

export default DashboardStatCard;
