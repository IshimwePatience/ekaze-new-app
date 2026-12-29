import { useCallback, useState } from "react";
import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { abasareApi, apiErrorMessage, type AbasareLog, type AbasareScope, type BlockPayload } from "@/api/abasareService";
import BlockDriverModal, { type AbasareModalDriver } from "./BlockDriverModal";
import TransferDriverModal from "./TransferDriverModal";
import { WorkStatusBadge, blockedByLabel, blockedUntilLabel } from "./WorkStatusBadge";

const actionLabel = (l: AbasareLog) => {
  if (l.action === "block") return `Blocked by ${blockedByLabel(l.by_role)} · ${blockedUntilLabel(l.blocked_until)}`;
  if (l.action === "unblock") return `Block lifted by ${blockedByLabel(l.by_role)}`;
  return `Transferred ${l.from_company ? `from ${l.from_company.name} ` : ""}to ${l.to_company?.name || "another Bar"}`;
};

/**
 * Block / Lift block / Transfer / History for Abasare drivers.
 * scope "police" uses Police endpoints (all Abasare); "bar" uses the company's own drivers.
 */
export function useAbasareActions(scope: AbasareScope, onChanged: () => void) {
  const { toast } = useToast();
  const [blockTarget, setBlockTarget] = useState<AbasareModalDriver | null>(null);
  const [unblockTarget, setUnblockTarget] = useState<AbasareModalDriver | null>(null);
  const [transferTarget, setTransferTarget] = useState<AbasareModalDriver | null>(null);
  const [historyTarget, setHistoryTarget] = useState<AbasareModalDriver | null>(null);
  const [history, setHistory] = useState<(Awaited<ReturnType<typeof abasareApi.driverDetail>>) | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [bars, setBars] = useState<Array<{ id: number; name: string }>>([]);
  const [pending, setPending] = useState(false);

  const run = async (fn: () => Promise<any>, okTitle: string, failTitle: string, close: () => void) => {
    setPending(true);
    try {
      const res = await fn();
      toast({ variant: "success", title: okTitle, description: res?.message });
      close();
      onChanged();
    } catch (err: any) {
      toast({ variant: "destructive", title: failTitle, description: apiErrorMessage(err, failTitle) });
    } finally {
      setPending(false);
    }
  };

  const openTransfer = useCallback(
    async (d: AbasareModalDriver) => {
      setTransferTarget(d);
      try {
        setBars(await abasareApi.bars(scope));
      } catch (err: any) {
        toast({ variant: "destructive", title: "Could not load Bars", description: apiErrorMessage(err, "") });
      }
    },
    [scope, toast]
  );

  const openHistory = useCallback(
    async (d: AbasareModalDriver) => {
      setHistoryTarget(d);
      setHistory(null);
      setHistoryLoading(true);
      try {
        setHistory(await abasareApi.driverDetail(scope, d.id));
      } catch (err: any) {
        toast({ variant: "destructive", title: "Could not load history", description: apiErrorMessage(err, "") });
        setHistoryTarget(null);
      } finally {
        setHistoryLoading(false);
      }
    },
    [scope, toast]
  );

  const modals = (
    <>
      <BlockDriverModal
        driver={blockTarget}
        isOpen={!!blockTarget}
        isSubmitting={pending}
        blockedByLabel={scope === "police" ? "Police" : "your Bar"}
        onClose={() => !pending && setBlockTarget(null)}
        onConfirm={(payload: BlockPayload) =>
          run(() => abasareApi.block(scope, blockTarget!.id, payload), "Driver Blocked", "Block Failed", () => setBlockTarget(null))
        }
      />

      <TransferDriverModal
        driver={transferTarget}
        bars={bars}
        isOpen={!!transferTarget}
        isSubmitting={pending}
        onClose={() => !pending && setTransferTarget(null)}
        onConfirm={(toId, reason) =>
          run(() => abasareApi.transfer(scope, transferTarget!.id, toId, reason), "Driver Transferred", "Transfer Failed", () => setTransferTarget(null))
        }
      />

      <AlertDialog open={!!unblockTarget} onOpenChange={(open) => !open && !pending && setUnblockTarget(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-slate-900">Lift Block?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-800">{unblockTarget?.name}</span> will be allowed to work again and show in{" "}
              <span className="font-semibold text-green-700">Green</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 mt-4">
            <AlertDialogCancel disabled={pending} className="h-8 text-xs">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault();
                run(() => abasareApi.unblock(scope, unblockTarget!.id), "Block Lifted", "Could Not Lift Block", () => setUnblockTarget(null));
              }}
              className="h-8 text-xs bg-[#2478b8] hover:bg-[#1b6296] text-white flex items-center gap-1.5"
            >
              {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Lift Block</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!historyTarget} onOpenChange={(open) => !open && setHistoryTarget(null)}>
        <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl">
          <div className="px-5 pt-5 pb-3 border-b border-slate-200">
            <p className="text-base font-bold text-slate-900">{historyTarget?.name}</p>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              {history && <WorkStatusBadge status={history.work_status} blockedUntil={history.blocked_until} blockedByRole={history.blocked_by_role} showDetail />}
              {history?.company && <span className="text-xs text-slate-500">Bar: {history.company.name}</span>}
            </div>
            {history?.work_status === "blocked" && history.block_reason && (
              <p className="mt-2 text-xs text-slate-600">Reason: {history.block_reason}</p>
            )}
          </div>
          <div className="max-h-[55vh] overflow-y-auto px-5 py-3">
            {historyLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full bg-slate-100" />
                ))}
              </div>
            ) : !history?.history?.length ? (
              <p className="text-xs text-slate-500 py-4 text-center">No blocks or transfers yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {history.history.map((l) => (
                  <li key={l.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className={`text-xs font-semibold ${l.action === "block" ? "text-red-700" : l.action === "unblock" ? "text-green-700" : "text-slate-900"}`}>
                        {actionLabel(l)}
                      </span>
                      <span className="text-[11px] text-slate-400 whitespace-nowrap">{format(new Date(l.created_at), "MMM dd, yyyy hh:mm a")}</span>
                    </div>
                    {(l.reason || l.by_name) && (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {l.reason}
                        {l.reason && l.by_name ? " · " : ""}
                        {l.by_name}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

  return {
    openBlock: setBlockTarget,
    openUnblock: setUnblockTarget,
    openTransfer,
    openHistory,
    modals,
  };
}

export default useAbasareActions;
