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

export const tableTabBadgeClass =
  "inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full text-xs font-medium transition-colors bg-[#eef1f5] text-slate-600 group-data-[state=active]:bg-white group-data-[state=active]:text-slate-900 group-data-[state=active]:font-semibold";

export const tableTabListClass =
  "bg-white px-0 py-2.5 h-auto border-b border-slate-200 w-full justify-start rounded-none gap-2 flex items-center overflow-x-auto no-scrollbar";

export const tableTabTriggerClass =
  "group px-3.5 py-1.5 rounded-lg text-[13.5px] font-medium whitespace-nowrap transition-colors inline-flex items-center gap-2 cursor-pointer shrink-0 border-0 bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 data-[state=active]:bg-[#eef1f5] data-[state=active]:text-slate-900 data-[state=active]:font-semibold data-[state=active]:shadow-none";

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
    <div
      className={cn(
        "border-b border-slate-200 px-0 py-2.5 bg-white flex items-center gap-2 overflow-x-auto no-scrollbar",
        className
      )}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-[13.5px] whitespace-nowrap transition-colors inline-flex items-center gap-2 cursor-pointer shrink-0 border-0",
              isActive
                ? "bg-[#eef1f5] text-slate-900 font-semibold"
                : "bg-transparent text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-50"
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full text-xs font-medium transition-colors",
                  isActive
                    ? "bg-white text-slate-900 font-semibold"
                    : "bg-[#eef1f5] text-slate-600"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
