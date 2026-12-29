import { format } from "date-fns";

interface WorkStatusBadgeProps {
  status?: string | null;
  blockedUntil?: string | null;
  blockedByRole?: string | null;
  showDetail?: boolean;
}

export const blockedByLabel = (role?: string | null) =>
  role === "police" ? "Police" : role === "company" ? "Bar" : role === "admin" ? "System admin" : "—";

export const blockedUntilLabel = (until?: string | null) =>
  until ? format(new Date(until), "MMM dd, yyyy 'at' hh:mm a") : "Until lifted";

// Green = allowed to work as Umusare, Red = blocked
export const WorkStatusBadge = ({ status, blockedUntil, blockedByRole, showDetail = false }: WorkStatusBadgeProps) => {
  const blocked = status === "blocked";
  return (
    <div className="flex flex-col gap-0.5">
      <span
        className={`inline-flex w-fit items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold font-sans ${
          blocked ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
        }`}
      >
        <span className={`w-2 h-2 rounded-full ${blocked ? "bg-red-600" : "bg-green-600"}`} />
        {blocked ? "Blocked" : "Allowed"}
      </span>
      {blocked && showDetail && (
        <span className="text-[11px] text-slate-500 font-sans">
          By {blockedByLabel(blockedByRole)} · {blockedUntilLabel(blockedUntil)}
        </span>
      )}
    </div>
  );
};

export default WorkStatusBadge;
