import React from "react";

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
  icon: React.ComponentType<{ className?: string }>;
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
      className="w-full text-left bg-[#f0f4f9] hover:bg-[#e6eef7] border border-slate-200/90 hover:border-[#2478b8]/45 rounded-xl p-1 flex flex-col transition-all cursor-pointer group"
    >
      {/* Top outer bar matching Picture 2 header */}
      <div className="px-3 py-2 flex items-center justify-between gap-2 w-full">
        <span className="text-xs font-medium text-slate-600 group-hover:text-[#1b6296] transition-colors truncate">
          {title}
        </span>
        <Icon className="w-4 h-4 text-[#2478b8] shrink-0" />
      </div>

      {/* Inset inner white card */}
      <div className="bg-white rounded-[10px] border border-slate-200/80 px-4 py-3.5 w-full flex-1 flex flex-col justify-between">
        <div className="text-[26px] leading-tight font-bold text-slate-900 tracking-tight">
          {value}
        </div>

        <div className="mt-2">
          <div className="text-xs font-semibold text-slate-800 leading-snug">{subtitle}</div>
          {meta && <div className="text-[11px] text-slate-400 mt-0.5">{meta}</div>}
        </div>
      </div>
    </button>
  );
};

export default DashboardStatCard;
