import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useGenerateBusinessCards } from "@/hooks/useWorkerRegistration";
import { companyApi } from "@/api/companyService";
import { useToast } from "@/hooks/use-toast";
import { userKeys } from "@/hooks/useUsers";
import type { CardPaymentInfo, CardPayStatus } from "@/components/common/CardPaymentModal";

export const isDriverCardPaid = (driverOrWorker: any): boolean =>
  Boolean(driverOrWorker?.card_paid || driverOrWorker?.card_paid_at);

/**
 * Shared card generation, MTN MoMo payment polling, and card printing hook
 * used by Admin User Management and Company Detail worker views.
 */
export const useCardPaymentFlow = (onClearedSelection?: () => void) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const generateCardsMutation = useGenerateBusinessCards();

  const [cardPayment, setCardPayment] = useState<CardPaymentInfo | null>(null);
  const [cardPayPhone, setCardPayPhone] = useState("");
  const [cardPayStatus, setCardPayStatus] = useState<CardPayStatus>("idle");
  const [cardPayMessage, setCardPayMessage] = useState("");

  const invalidateCardQueries = () => {
    queryClient.invalidateQueries({ queryKey: userKeys.all });
    queryClient.invalidateQueries({ queryKey: ["company-workers"] });
    queryClient.invalidateQueries({ queryKey: ["company-full-details"] });
  };

  const openPrintCards = (workerIds: number[], message?: string) => {
    if (!workerIds.length) return;
    toast({
      variant: "success",
      title: "Success!",
      description: message || `${workerIds.length} card(s) ready.`,
    });
    window.open(`/company/workers/print-cards?ids=${workerIds.join(",")}`, "_blank");
  };

  const requestCards = (workerIds: number[], clearSelection: boolean) => {
    if (!workerIds.length) return;
    generateCardsMutation.mutate(workerIds, {
      onSuccess: (response: any) => {
        if (response?.requires_payment) {
          setCardPayStatus("idle");
          setCardPayMessage("");
          setCardPayment({
            workerIds,
            feePerCard: Number(response.data?.fee_per_card || 0),
            unpaidCount: Number(response.data?.unpaid_count || workerIds.length),
            totalAmount: Number(response.data?.total_amount || 0),
          });
          return;
        }
        if (response?.data?.pdf_url) {
          invalidateCardQueries();
          openPrintCards(workerIds, response.message);
          if (clearSelection) onClearedSelection?.();
        } else {
          toast({ variant: "destructive", title: "Error", description: "Failed to generate cards." });
        }
      },
      onError: (err: any) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: err?.response?.data?.message || "Failed to generate business cards.",
        });
      },
    });
  };

  const pollCardPayment = async (referenceId: string, workerIds: number[]) => {
    const maxAttempts = 100; // 5 minutes client poll; server also continues watching in background
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const res = await companyApi.checkCardPaymentStatus(referenceId);
        const status = String(res?.payment_status || res?.status || "").toUpperCase();
        if (status === "SUCCESSFUL") {
          const gen = await companyApi.generateBusinessCards({ worker_ids: workerIds });
          setCardPayment(null);
          setCardPayStatus("idle");
          onClearedSelection?.();
          invalidateCardQueries();
          if (gen?.data?.pdf_url) openPrintCards(workerIds, "Payment confirmed via MTN MoMo. Cards generated.");
          return;
        }
        if (status === "FAILED") {
          setCardPayStatus("failed");
          setCardPayMessage(res?.reason ? `MTN MoMo payment failed: ${res.reason}` : "MTN MoMo payment failed or was rejected.");
          return;
        }
      } catch {
        // Keep polling on transient errors
      }
    }
    setCardPayStatus("failed");
    setCardPayMessage("Payment not confirmed in time. If you approved it, try again — paid cards won't be charged twice.");
  };

  const handlePayForCards = () => {
    if (!cardPayment) return;
    const phone = cardPayPhone.replace(/\s+/g, "");
    if (!/^(\+?250|0)?7[89]\d{7}$/.test(phone)) {
      setCardPayStatus("failed");
      setCardPayMessage("Enter a valid MTN Rwanda number (078 / 079).");
      return;
    }
    setCardPayStatus("sending");
    setCardPayMessage("");
    generateCardsMutation.mutate(
      { workerIds: cardPayment.workerIds, payPhone: phone },
      {
        onSuccess: (response: any) => {
          const ref = response?.data?.reference_id;
          if (response?.payment_pending && ref) {
            setCardPayStatus("waiting");
            setCardPayMessage(response.message || "Approve the MTN MoMo prompt on your phone (*182*7*1#).");
            pollCardPayment(ref, cardPayment.workerIds);
          } else if (response?.data?.pdf_url) {
            invalidateCardQueries();
            const ids = cardPayment.workerIds;
            setCardPayment(null);
            onClearedSelection?.();
            openPrintCards(ids, response.message);
          } else {
            setCardPayStatus("failed");
            setCardPayMessage(response?.message || "Could not start MTN MoMo payment.");
          }
        },
        onError: (err: any) => {
          setCardPayStatus("failed");
          setCardPayMessage(err?.response?.data?.message || "Could not start MTN MoMo payment.");
        },
      }
    );
  };

  return {
    cardPayment,
    closeCardPayment: () => setCardPayment(null),
    cardPayPhone,
    setCardPayPhone,
    cardPayStatus,
    cardPayMessage,
    isGeneratingCards: generateCardsMutation.isPending,
    openPrintCards,
    requestCards,
    handlePayForCards,
  };
};
