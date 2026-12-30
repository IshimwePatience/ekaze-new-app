import React from "react";
import { cn } from "@/lib/utils";

export interface TableTabItem<T extends string = string> {
  key: T;
  label: React.ReactNode;
  count?: React.ReactNode;
  icon?: React.ReactNode;
}

interface TableTabsProps<T extends string = string> {
  tabs: TableTabItem<T>[];
  activeTab: T;
  onChange: (key: T) => void;
  className?: string;
}

// Pill tab design: 44px pills, 16px labels, bold active tab on a soft gray pill,
// round count badges (white on the active tab, soft gray on the others).
export const tableTabBadgeClass =
  "inline-flex items-center justify-center min-w-[28px] h-7 px-2.5 rounded-full text-[13px] font-medium transition-colors bg-[#eef2f6] text-slate-600 group-data-[state=active]:bg-white group-data-[state=active]:text-slate-900";

export const tableTabListClass =
  "bg-white px-0 py-3 h-auto border-b border-slate-200 w-full justify-start rounded-none gap-2 flex items-center overflow-x-auto no-scrollbar";

// Same pills as before; only the text changed to the Drive look (14px, medium, dark) and no icons.
export const tableTabTriggerClass =
  "ek-tab group h-11 px-[18px] rounded-xl text-[14px] font-medium tracking-[0.1px] whitespace-nowrap transition-colors inline-flex items-center gap-2.5 cursor-pointer shrink-0 border-0 bg-transparent text-[#1f1f1f] hover:bg-slate-50 data-[state=active]:bg-[#e8edf3] data-[state=active]:text-[#1f1f1f] data-[state=active]:font-medium data-[state=active]:shadow-none [&>svg]:hidden";

/**
 * Shared table tab strip using the pill design:
 * active tab has a soft gray pill background with a white circular count badge,
 * inactive tabs are plain text with a soft gray circular count badge.
 */
export function TableTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  className,
}: TableTabsProps<T>) {
  return (
    <div className={cn(tableTabListClass, className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            data-state={isActive ? "active" : "inactive"}
            onClick={() => onChange(tab.key)}
            className={tableTabTriggerClass}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && <span className={tableTabBadgeClass}>{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
