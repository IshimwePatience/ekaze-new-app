import React, { useState, useEffect, useCallback, useRef } from "react";
import { X, Pin, Loader2, ChevronDown } from "lucide-react";

/**
 * ID Card icon matching the Get Cards / Generate Cards pills.
 */
export const IdCardIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <rect x="2" y="4" width="20" height="16" rx="2.5" />
    <circle cx="8.5" cy="10.5" r="2.2" />
    <path d="M5.5 16.5c.7-1.6 2-2.3 3-2.3s2.3.7 3 2.3" />
    <line x1="14.5" y1="9.5" x2="19" y2="9.5" />
    <line x1="14.5" y1="13" x2="19" y2="13" />
    <line x1="14.5" y1="16.5" x2="17.5" y2="16.5" />
  </svg>
);

export const PinnedIndicator: React.FC<{ className?: string }> = ({ className = "" }) => (
  <Pin
    className={`w-3.5 h-3.5 text-[#1b6eb2] fill-[#1b6eb2] inline-block shrink-0 ${className}`}
    title="Pinned row"
  />
);

export function useTablePin(tableKey: string) {
  const storageKey = `ekaze_pinned_${tableKey}`;
  const [pinnedSet, setPinnedSet] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
    } catch {
      return new Set();
    }
  });
  const [pinFilter, setPinFilter] = useState<"all" | "pinned" | "unpinned">("all");

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(pinnedSet)));
    } catch {
      // ignore storage errors
    }
  }, [storageKey, pinnedSet]);

  useEffect(() => {
    if (pinnedSet.size === 0 && pinFilter !== "all") {
      setPinFilter("all");
    }
  }, [pinnedSet.size, pinFilter]);

  const isPinned = useCallback(
    (id: string | number) => pinnedSet.has(String(id)),
    [pinnedSet]
  );

  const togglePinIds = useCallback((ids: (string | number)[]) => {
    const strIds = ids.map(String);
    if (strIds.length === 0) return;
    setPinnedSet((prev) => {
      const allPinned = strIds.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allPinned) {
        strIds.forEach((id) => next.delete(id));
      } else {
        strIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, []);

  const areAllPinned = useCallback(
    (ids: (string | number)[]) =>
      ids.length > 0 && ids.every((id) => pinnedSet.has(String(id))),
    [pinnedSet]
  );

  const sortWithPinned = useCallback(
    <T,>(rows: T[], getId: (row: T) => string | number): T[] => {
      if (!Array.isArray(rows)) return rows;
      let working = rows;
      if (pinFilter === "pinned") {
        working = rows.filter((r) => pinnedSet.has(String(getId(r))));
      } else if (pinFilter === "unpinned") {
        working = rows.filter((r) => !pinnedSet.has(String(getId(r))));
      }
      if (pinnedSet.size === 0 || working.length <= 1) return working;
      const pinned: T[] = [];
      const rest: T[] = [];
      for (const r of working) {
        if (pinnedSet.has(String(getId(r)))) pinned.push(r);
        else rest.push(r);
      }
      return [...pinned, ...rest];
    },
    [pinnedSet, pinFilter]
  );

  const hasPinned = pinnedSet.size > 0;

  return {
    pinnedSet,
    hasPinned,
    pinFilter,
    setPinFilter,
    pinFilterProps: {
      hasPinned,
      pinFilter,
      onPinFilterChange: setPinFilter,
    },
    isPinned,
    togglePinIds,
    areAllPinned,
    sortWithPinned,
  };
}

interface TableBulkActionBarProps {
  selectedCount: number;
  totalCount?: number;
  allSelected?: boolean;
  onClearSelection: () => void;
  onToggleSelectAll?: () => void;
  allPinned?: boolean;
  onTogglePin: () => void;
  paidCardIds?: number[];
  unpaidCardIds?: number[];
  isLoadingCards?: boolean;
  onGetCards?: (ids: number[]) => void;
  onGenerateCards?: (ids: number[]) => void;
  children?: React.ReactNode;
}

export const TableBulkActionBar: React.FC<TableBulkActionBarProps> = ({
  selectedCount,
  totalCount,
  allSelected,
  onClearSelection,
  onToggleSelectAll,
  allPinned = false,
  onTogglePin,
  paidCardIds = [],
  unpaidCardIds = [],
  isLoadingCards = false,
  onGetCards,
  onGenerateCards,
  children,
}) => {
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!actionsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setActionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [actionsOpen]);

  const showSelectToggle =
    typeof totalCount === "number" && totalCount > 0 && typeof onToggleSelectAll === "function";

  return (
    <div className="my-2 px-4 py-2 rounded-full bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in duration-150">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onClearSelection}
          className="p-1 hover:bg-slate-200/80 rounded-full text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          title="Clear selection"
        >
          <X className="w-4 h-4" />
        </button>

        <span className="text-[13px] font-semibold text-slate-800">
          {selectedCount} selected
        </span>

        {showSelectToggle && (
          <button
            type="button"
            onClick={onToggleSelectAll}
            className="text-xs text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
          >
            ({allSelected ? "Deselect all" : "Select all"})
          </button>
        )}

        {/* Pin Pill */}
        <button
          type="button"
          onClick={onTogglePin}
          className={`h-8 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
            allPinned
              ? "bg-[#e8f0fe] border-[#2478b8]/40 text-[#1b6eb2]"
              : "bg-white hover:bg-slate-100 border-slate-300/80 text-slate-800"
          }`}
        >
          <Pin className={`w-3.5 h-3.5 ${allPinned ? "fill-[#1b6eb2]" : ""}`} />
          <span>{allPinned ? "Unpin" : "Pin"}</span>
        </button>

        {/* Paid Drivers: Get Cards (count) */}
        {onGetCards && paidCardIds.length > 0 && (
          <button
            type="button"
            onClick={() => onGetCards(paidCardIds)}
            disabled={isLoadingCards}
            className="h-8 px-3.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300/80 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <IdCardIcon className="w-4 h-4 text-slate-700" />
            <span>Get Cards ({paidCardIds.length})</span>
          </button>
        )}

        {/* Unpaid Drivers: Generate Cards (count Unpaid) */}
        {onGenerateCards && unpaidCardIds.length > 0 && (
          <button
            type="button"
            onClick={() => onGenerateCards(unpaidCardIds)}
            disabled={isLoadingCards}
            className="h-8 px-3.5 rounded-full bg-[#e8f0fe]/70 hover:bg-[#d3e3fd] border border-[#2478b8]/40 text-[#1b6eb2] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isLoadingCards ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <IdCardIcon className="w-4 h-4 text-[#1b6eb2]" />
            )}
            <span>Generate Cards ({unpaidCardIds.length} Unpaid)</span>
          </button>
        )}

        {children}

        {/* Actions Dropdown matching reference pill toolbar */}
        <div className="relative" ref={actionsRef}>
          <button
            type="button"
            onClick={() => setActionsOpen((prev) => !prev)}
            className="h-8 px-3.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300/80 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Actions</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>
          {actionsOpen && (
            <div className="absolute left-0 top-full mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
              <button
                type="button"
                onClick={() => {
                  onTogglePin();
                  setActionsOpen(false);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Pin className={`w-3.5 h-3.5 ${allPinned ? "text-[#1b6eb2] fill-[#1b6eb2]" : "text-slate-500"}`} />
                <span>{allPinned ? "Unpin Selected" : "Pin Selected"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearSelection();
                  setActionsOpen(false);
                }}
                className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5 text-slate-500" />
                <span>Clear Selection</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
