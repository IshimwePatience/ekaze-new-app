import React from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Check, Loader2, X } from "lucide-react";

export interface CardPaymentInfo {
  workerIds: number[];
  feePerCard: number;
  unpaidCount: number;
  totalAmount: number;
}

export type CardPayStatus = "idle" | "sending" | "waiting" | "failed";

interface CardPaymentModalProps {
  cardPayment: CardPaymentInfo | null;
  cardPayPhone: string;
  onCardPayPhoneChange: (val: string) => void;
  cardPayStatus: CardPayStatus;
  cardPayMessage: string;
  onClose: () => void;
  onPay: () => void;
}

/** Format "dd/MM/yyyy - dd/MM/yyyy" 1-year validity range for a paid/generated card. */
export const formatCardValidityRange = (paidAt?: string | null, fallbackDate?: string | null): string => {
  const baseDate = paidAt
    ? new Date(paidAt)
    : fallbackDate
    ? new Date(fallbackDate)
    : new Date();
  const safeBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;
  const expiryDate = new Date(safeBase);
  expiryDate.setFullYear(expiryDate.getFullYear() + 1);

  const fmt = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

  return `${fmt(safeBase)} - ${fmt(expiryDate)}`;
};

export const CardPaymentModal: React.FC<CardPaymentModalProps> = ({
  cardPayment,
  cardPayPhone,
  onCardPayPhoneChange,
  cardPayStatus,
  cardPayMessage,
  onClose,
  onPay,
}) => {
  const isBusy = cardPayStatus === "sending" || cardPayStatus === "waiting";

  return (
    <Dialog
      open={!!cardPayment}
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
    >
      <DialogContent
        hideCloseButton={true}
        className="sm:max-w-[720px] w-[95vw] max-w-[95vw] bg-white text-[#222222] border border-slate-200 rounded-lg p-0 shadow-2xl overflow-hidden text-left"
        style={{
          fontFamily: "'Golos Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 p-8 sm:p-9 pb-6">
          {/* LEFT COLUMN: PAYMENT DETAILS & MOMO INPUT */}
          <div className="md:pr-8 pb-6 md:pb-0 flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-3xl font-bold text-[#222222] tracking-tight mb-1">
                Payment methods
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Enter your MTN MoMo phone number to complete payment.
              </p>
            </div>

            {cardPayment && (
              <div className="rounded-[4px] bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between items-center">
                  <span>Fee per card</span>
                  <span className="font-semibold text-slate-800">{cardPayment.feePerCard.toLocaleString()} RWF</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Cards to pay</span>
                  <span className="font-semibold text-slate-800">{cardPayment.unpaidCount}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                  <span>Total</span>
                  <span className="text-[#2478b8] text-sm">{cardPayment.totalAmount.toLocaleString()} RWF</span>
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700">
                Phone Number *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={cardPayPhone}
                  onChange={(e) => onCardPayPhoneChange(e.target.value)}
                  placeholder="078xxxxxxx"
                  disabled={isBusy}
                  style={{ fontSize: "16px", height: "46px" }}
                  className="w-full px-3.5 pr-24 rounded-[4px] border border-[#a5b2c0] focus:border-[#2478b8] focus:outline-none transition-colors bg-white text-slate-900 placeholder:text-slate-400"
                  required
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#ffcc00] text-black">
                    MTN
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#2478b8] text-white">
                    MoMo
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed font-normal">
              By providing your phone number, you allow Ekaze to initiate an MTN MoMo prompt of{" "}
              <span className="font-semibold text-slate-700">{cardPayment?.totalAmount.toLocaleString() || 100} RWF</span> to
              your device to complete driver card generation.
            </p>

            {cardPayStatus === "waiting" && (
              <div className="flex items-center gap-2 p-2.5 bg-blue-50 border border-blue-200 text-[#2478b8] rounded text-xs">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{cardPayMessage || "Waiting for MTN MoMo approval on your phone (*182*7*1#)..."}</span>
              </div>
            )}
            {cardPayStatus === "failed" && cardPayMessage && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-600 rounded text-xs">
                {cardPayMessage}
              </div>
            )}

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (!isBusy) onClose();
                }}
                disabled={isBusy}
                className="w-1/3 h-11 border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-[6px] transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onPay}
                disabled={isBusy}
                className="flex-1 h-11 bg-[#2478b8] hover:bg-[#1b6296] text-white font-bold text-sm sm:text-base rounded-[6px] transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                {isBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {cardPayStatus === "failed"
                    ? "Retry Payment"
                    : `Pay ${cardPayment?.totalAmount.toLocaleString() || 100} RWF`}
                </span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: SUPPORT DETAILS */}
          <div className="md:pl-8 pt-6 md:pt-0 relative flex flex-col justify-between">
            <button
              type="button"
              onClick={() => {
                if (!isBusy) onClose();
              }}
              className="absolute top-0 right-0 text-slate-700 hover:text-black p-1 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-6 h-6 stroke-[2.5]" />
            </button>

            <div>
              <h3 className="text-[26px] font-bold text-[#222222] leading-tight mb-6 pr-8">
                If you have any <br />
                question, contact us:
              </h3>

              <ul className="space-y-3 mb-6">
                <li className="flex items-center gap-3 text-[#333333] text-[14px]">
                  <Check className="w-5 h-5 text-[#2478b8] stroke-[3.5] shrink-0" />
                  <span>Phone &amp; WhatsApp: 0783202922</span>
                </li>
                <li className="flex items-center gap-3 text-[#333333] text-[14px]">
                  <Check className="w-5 h-5 text-[#2478b8] stroke-[3.5] shrink-0" />
                  <span>Quick response within 15 minutes</span>
                </li>
                <li className="flex items-center gap-3 text-[#333333] text-[14px]">
                  <Check className="w-5 h-5 text-[#2478b8] stroke-[3.5] shrink-0" />
                  <span>Worker verification &amp; contracts</span>
                </li>
                <li className="flex items-center gap-3 text-[#333333] text-[14px]">
                  <Check className="w-5 h-5 text-[#2478b8] stroke-[3.5] shrink-0" />
                  <span>24/7 dedicated platform support</span>
                </li>
              </ul>
            </div>

            <div className="pt-2 select-none">
              <div className="flex items-baseline gap-1.5">
                <span
                  className="text-2xl font-bold italic tracking-tight text-[#2478b8]"
                  style={{ fontFamily: "'Brush Script MT', 'Dancing Script', 'Segoe Script', cursive, sans-serif" }}
                >
                  Ekaze
                </span>
                <span className="text-[10px] text-slate-400 font-sans font-semibold">™</span>
              </div>
              <p className="text-[11px] text-[#2478b8] font-medium tracking-tight">
                Earn trust whenever you manage with us
              </p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 px-8 py-3.5 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-[14px] text-[#333333] font-normal">
            Need urgent assistance right away?
          </span>
          <a
            href="https://wa.me/250783202922"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 px-5 bg-[#2478b8] hover:bg-[#1b6296] text-white font-bold text-xs sm:text-sm rounded-[6px] transition-colors cursor-pointer shadow-xs inline-flex items-center justify-center gap-2"
          >
            <span>WhatsApp 0783202922</span>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
};
