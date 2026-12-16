import React, { useState, useEffect } from "react";
import { X, AlertCircle, Loader2, ShieldAlert } from "lucide-react";
import { formatDriverCardNumber } from "@/utils/cardNumber";

interface SuspendWorkerModalProps {
  worker: any | null;
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (payload: { reason: string; category: string }) => Promise<void> | void;
}

const SUSPENSION_CATEGORIES = [
  "Safety / Reckless Driving",
  "Misconduct / Attitude",
  "Vehicle Damage",
  "Absenteeism",
  "Policy / Contract Breach",
  "Other",
];

export const SuspendWorkerModal: React.FC<SuspendWorkerModalProps> = ({
  worker,
  isOpen,
  isSubmitting = false,
  onClose,
  onConfirm,
}) => {
  const [category, setCategory] = useState<string>(SUSPENSION_CATEGORIES[0]);
  const [reason, setReason] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (isOpen) {
      setCategory(SUSPENSION_CATEGORIES[0]);
      setReason("");
      setError("");
    }
  }, [isOpen, worker?.id]);

  if (!isOpen || !worker) return null;

  const rawName =
    worker?.user?.name ||
    worker?.name ||
    `${worker?.first_name || ""} ${worker?.last_name || ""}`.trim() ||
    "this driver";
  const cleanName = rawName.replace(/\s*\(Worker\)\s*/gi, "").trim();
  const cardNumber = formatDriverCardNumber(worker.id, worker?.extended_profile?.card_number);
  const nationalId = worker?.user?.national_id || worker?.national_id || null;

  const handleSubmit = async () => {
    const cleanReason = reason.trim();
    if (cleanReason.length < 5) {
      setError("Please enter a clear suspension reason (at least 5 characters) so other companies can review this driver's behavior.");
      return;
    }
    setError("");
    await onConfirm({ reason: cleanReason, category });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-[480px] bg-white text-[#3c4043] rounded-[28px] p-6 font-['Roboto',_'Google_Sans',_sans-serif] tracking-[0.2px] text-left relative shadow-[0_12px_40px_rgba(0,0,0,0.18)] max-h-[92vh] flex flex-col">
        {/* Top Header Bar: Drag Handle on Left + Close X on Right */}
        <div className="flex items-center justify-between pb-3">
          <div className="flex flex-col gap-[3px] p-1 opacity-60 hover:opacity-100 transition-opacity cursor-grab">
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

        {/* Main Title (Google style with blue underline) */}
        <div className="pt-1 pb-3">
          <div className="w-full text-[22px] font-normal text-[#1f1f1f] pb-1.5 border-b-2 border-[#2478b8]">
            <span>Suspend Driver</span>
          </div>
        </div>

        {/* Pills Row: Target Driver Identity */}
        <div className="flex items-center gap-2 pt-2 pb-5 text-[13px] font-medium flex-wrap">
          <span className="px-3.5 py-1.5 rounded-lg bg-[#c2e7ff] text-[#001d35] font-semibold">
            {cleanName}
          </span>
          <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#444746] text-[12px] font-medium">
            {cardNumber}
          </span>
          {nationalId && (
            <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-[#444746] text-[12px] font-medium">
              NID: {nationalId}
            </span>
          )}
        </div>

        {/* Form Body with numbered items matching Import Excel */}
        <div className="space-y-4 pt-1 text-[14px] text-[#3c4043] overflow-y-auto max-h-[55vh] pr-1">
          {/* Step 1: Behavior Category */}
          <div className="flex items-start gap-4">
            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 select-none">
              1
            </span>
            <div className="w-full">
              <div className="text-[14px] font-normal text-[#1f1f1f] mb-2">
                Select Behavior / Suspension Category
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUSPENSION_CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                        selected
                          ? "bg-[#c2e7ff] text-[#001d35] border-[#2478b8]/30 font-semibold"
                          : "bg-white text-[#444746] border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 2: Reason Input */}
          <div className="flex items-start gap-4">
            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 select-none">
              2
            </span>
            <div className="w-full">
              <label
                htmlFor="suspend-reason-input"
                className="block text-[14px] font-normal text-[#1f1f1f] mb-1.5"
              >
                Reason for Suspension <span className="text-red-500">*</span>
              </label>
              <textarea
                id="suspend-reason-input"
                rows={4}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Write a clear explanation of why you are suspending this driver (this behavior reason helps other companies evaluating this driver in Global Behavior)..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-[13px] text-[#1f1f1f] placeholder:text-slate-400 focus:outline-none focus:border-[#2478b8] focus:ring-2 focus:ring-[#2478b8]/15 resize-none"
              />
              {error && (
                <div className="mt-2 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          </div>

          {/* Step 3: Global Behavior Notice */}
          <div className="flex items-start gap-4">
            <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5 select-none">
              3
            </span>
            <div className="w-full">
              <div className="text-[14px] font-normal text-[#1f1f1f] flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#2478b8]" />
                <span>Behavior Visibility & Account Restriction</span>
              </div>
              <div className="text-[12px] text-[#444746] mt-0.5 leading-relaxed">
                This driver will be moved to your <span className="font-medium text-slate-800">Suspended</span> tab, their login access will be restricted, and your suspension reason will remain visible in <span className="font-medium text-slate-800">Global Behavior</span> for other companies.
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions: Cancel link + Action pill button */}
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
            onClick={handleSubmit}
            disabled={isSubmitting || !reason.trim()}
            className="bg-[#2478b8] hover:bg-[#1b6296] disabled:opacity-50 text-white font-medium text-[14px] px-7 py-2.5 rounded-full shadow-xs transition-all cursor-pointer flex items-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>{isSubmitting ? "Suspending..." : "Suspend Driver"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuspendWorkerModal;
