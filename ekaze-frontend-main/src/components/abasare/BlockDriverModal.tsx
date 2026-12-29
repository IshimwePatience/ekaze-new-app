import React, { useEffect, useState } from "react";
import type { BlockPayload, DurationUnit } from "@/api/abasareService";
import { NumberedFormModal, FormStep, formInputClass, chipClass } from "./NumberedFormModal";

export interface AbasareModalDriver {
  id: number;
  name: string;
  national_id?: string | null;
  driving_licence_number?: string | null;
  company?: { id: number; name: string } | null;
}

interface BlockDriverModalProps {
  driver: AbasareModalDriver | null;
  isOpen: boolean;
  isSubmitting?: boolean;
  blockedByLabel: string; // "Police" or "Bar"
  onClose: () => void;
  onConfirm: (payload: BlockPayload) => Promise<void> | void;
}

const UNITS: Array<{ value: DurationUnit; label: string }> = [
  { value: "hours", label: "Hours" },
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
  { value: "indefinite", label: "Until lifted" },
];

export const BlockDriverModal: React.FC<BlockDriverModalProps> = ({
  driver,
  isOpen,
  isSubmitting = false,
  blockedByLabel,
  onClose,
  onConfirm,
}) => {
  const [unit, setUnit] = useState<DurationUnit>("days");
  const [value, setValue] = useState("1");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setUnit("days");
      setValue("1");
      setReason("");
      setError("");
    }
  }, [isOpen, driver?.id]);

  if (!driver) return null;

  const handleSubmit = async () => {
    if (reason.trim().length < 3) return setError("Write the reason for blocking this driver.");
    const n = Number(value);
    if (unit !== "indefinite" && (!Number.isFinite(n) || n <= 0)) return setError("Enter how long the block lasts.");
    setError("");
    await onConfirm({ reason: reason.trim(), duration_unit: unit, ...(unit !== "indefinite" ? { duration_value: n } : {}) });
  };

  return (
    <NumberedFormModal
      isOpen={isOpen}
      title="Block Driver"
      pills={[driver.name, driver.driving_licence_number ? `Licence: ${driver.driving_licence_number}` : null, driver.national_id ? `NID: ${driver.national_id}` : null]}
      isSubmitting={isSubmitting}
      submitLabel="Block Driver"
      submittingLabel="Blocking..."
      submitDisabled={!reason.trim()}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <FormStep n={1} label="How long is the block?">
        <div className="flex flex-wrap gap-1.5">
          {UNITS.map((u) => (
            <button key={u.value} type="button" onClick={() => setUnit(u.value)} className={chipClass(unit === u.value)}>
              {u.label}
            </button>
          ))}
        </div>
        {unit !== "indefinite" && (
          <div className="mt-3 flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError("");
              }}
              className={`${formInputClass} !w-24 !py-2`}
            />
            <span className="text-[13px] text-[#444746]">{UNITS.find((u) => u.value === unit)?.label.toLowerCase()}</span>
          </div>
        )}
      </FormStep>

      <FormStep n={2} htmlFor="block-reason-input" label={<>Reason <span className="text-red-500">*</span></>}>
        <textarea
          id="block-reason-input"
          rows={4}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (error) setError("");
          }}
          placeholder="Why is this driver blocked from working?"
          className={`${formInputClass} resize-none`}
        />
      </FormStep>

      <FormStep n={3}>
        <div className="text-[12px] text-[#444746] leading-relaxed">
          The driver shows in <span className="font-semibold text-red-700">Red</span> (blocked by {blockedByLabel}) until the block ends or is lifted, then back in{" "}
          <span className="font-semibold text-green-700">Green</span>.
        </div>
      </FormStep>
    </NumberedFormModal>
  );
};

export default BlockDriverModal;
