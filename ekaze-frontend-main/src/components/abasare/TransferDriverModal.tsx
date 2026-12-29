import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { NumberedFormModal, FormStep, formInputClass } from "./NumberedFormModal";
import type { AbasareModalDriver } from "./BlockDriverModal";

interface TransferDriverModalProps {
  driver: AbasareModalDriver | null;
  bars: Array<{ id: number; name: string }>;
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (toCompanyId: number, reason: string) => Promise<void> | void;
}

export const TransferDriverModal: React.FC<TransferDriverModalProps> = ({ driver, bars, isOpen, isSubmitting = false, onClose, onConfirm }) => {
  const [target, setTarget] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTarget(null);
      setQuery("");
      setReason("");
      setError("");
    }
  }, [isOpen, driver?.id]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bars.filter((b) => b.id !== driver?.company?.id && (!q || b.name.toLowerCase().includes(q)));
  }, [bars, query, driver?.company?.id]);

  if (!driver) return null;

  const handleSubmit = async () => {
    if (!target) return setError("Choose the Bar to transfer this driver to.");
    setError("");
    await onConfirm(target, reason.trim());
  };

  return (
    <NumberedFormModal
      isOpen={isOpen}
      title="Transfer Driver"
      pills={[driver.name, driver.company ? `From: ${driver.company.name}` : null]}
      isSubmitting={isSubmitting}
      submitLabel="Transfer"
      submittingLabel="Transferring..."
      submitDisabled={!target}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <FormStep n={1} label={<>Transfer to which Bar? <span className="text-red-500">*</span></>}>
        <div className="relative mb-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Bar..." className={`${formInputClass} !pl-9`} />
        </div>
        <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
          {options.length === 0 ? (
            <div className="px-3.5 py-3 text-xs text-slate-500">No other VIP Cars Bar found.</div>
          ) : (
            options.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setTarget(b.id);
                  if (error) setError("");
                }}
                className={`w-full text-left px-3.5 py-2.5 text-[13px] cursor-pointer transition-colors ${
                  target === b.id ? "bg-[#c2e7ff] text-[#001d35] font-semibold" : "hover:bg-slate-50 text-[#1f1f1f]"
                }`}
              >
                {b.name}
              </button>
            ))
          )}
        </div>
      </FormStep>

      <FormStep n={2} htmlFor="transfer-reason-input" label="Note (optional)">
        <textarea
          id="transfer-reason-input"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why is the driver moving?"
          className={`${formInputClass} resize-none`}
        />
      </FormStep>

      <FormStep n={3}>
        <div className="text-[12px] text-[#444746] leading-relaxed">
          The driver leaves the current Bar and is registered under the new Bar. Their history stays with them. A blocked driver cannot be transferred.
        </div>
      </FormStep>
    </NumberedFormModal>
  );
};

export default TransferDriverModal;
