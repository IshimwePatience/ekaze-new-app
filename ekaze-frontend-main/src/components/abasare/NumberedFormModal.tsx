import React from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";

// Google-style numbered form modal (same look as "Suspend Driver").
interface NumberedFormModalProps {
  isOpen: boolean;
  title: string;
  pills?: Array<string | null | undefined>;
  isSubmitting?: boolean;
  submitLabel: string;
  submittingLabel: string;
  submitDisabled?: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}

export const FormStep: React.FC<{ n: number; label?: React.ReactNode; htmlFor?: string; children?: React.ReactNode }> = ({ n, label, htmlFor, children }) => (
  <div className="flex items-start gap-4">
    <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 select-none">
      {n}
    </span>
    <div className="w-full">
      {label && (
        <label htmlFor={htmlFor} className="block text-[14px] font-normal text-[#1f1f1f] mb-1.5">
          {label}
        </label>
      )}
      {children}
    </div>
  </div>
);

export const formInputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[13px] text-[#1f1f1f] placeholder:text-slate-400 focus:outline-none focus:border-[#2478b8] focus:ring-2 focus:ring-[#2478b8]/15";

export const chipClass = (selected: boolean) =>
  `px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
    selected
      ? "bg-[#c2e7ff] text-[#001d35] border-[#2478b8]/30 font-semibold"
      : "bg-white text-[#444746] border-slate-200 hover:bg-slate-50"
  }`;

export const NumberedFormModal: React.FC<NumberedFormModalProps> = ({
  isOpen,
  title,
  pills = [],
  isSubmitting = false,
  submitLabel,
  submittingLabel,
  submitDisabled = false,
  error,
  onClose,
  onSubmit,
  children,
}) => {
  if (!isOpen) return null;
  const shownPills = pills.filter(Boolean) as string[];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-[480px] bg-white text-[#3c4043] rounded-[28px] p-6 font-['Roboto',_'Google_Sans',_sans-serif] tracking-[0.2px] text-left relative shadow-[0_12px_40px_rgba(0,0,0,0.18)] max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between pb-3">
          <div className="flex flex-col gap-[3px] p-1 opacity-60">
            <span className="w-4 h-[2px] bg-[#444746] rounded-full" />
            <span className="w-4 h-[2px] bg-[#444746] rounded-full" />
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-full text-[#444746] hover:text-[#1f1f1f] hover:bg-[#1f1f1f]/[0.08] transition-colors cursor-pointer disabled:opacity-50"
            title="Close"
          >
            <X className="w-5 h-5 stroke-[2]" />
          </button>
        </div>

        <div className="pt-1 pb-3">
          <div className="w-full text-[22px] font-normal text-[#1f1f1f] pb-1.5 border-b-2 border-[#2478b8]">
            <span>{title}</span>
          </div>
        </div>

        {shownPills.length > 0 && (
          <div className="flex items-center gap-2 pt-2 pb-5 text-[13px] font-medium flex-wrap">
            {shownPills.map((p, i) => (
              <span
                key={`${p}-${i}`}
                className={
                  i === 0
                    ? "px-3.5 py-1.5 rounded-lg bg-[#c2e7ff] text-[#001d35] font-semibold"
                    : "px-3 py-1.5 rounded-lg bg-slate-100 text-[#444746] text-[12px] font-medium"
                }
              >
                {p}
              </span>
            ))}
          </div>
        )}

        <div className="space-y-4 pt-1 text-[14px] text-[#3c4043] overflow-y-auto max-h-[55vh] pr-1">
          {children}
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-6 pb-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-[14px] font-medium text-[#2478b8] hover:bg-blue-50/60 px-4 py-2 rounded-full cursor-pointer transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || submitDisabled}
            className="bg-[#2478b8] hover:bg-[#1b6296] disabled:opacity-50 text-white font-medium text-[14px] px-7 py-2.5 rounded-full shadow-xs transition-all cursor-pointer flex items-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>{isSubmitting ? submittingLabel : submitLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NumberedFormModal;
