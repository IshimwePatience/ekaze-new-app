import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { AlertCircle, Loader2, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { TableTabs } from "@/components/common/TableTabs";
import { StudioFilterBar } from "@/components/common/StudioFilterBar";
import { DefaultAvatarSVG } from "@/components/common/DefaultAvatarSVG";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { useToast } from "@/hooks/use-toast";
import { abasareApi, apiErrorMessage, type OfficerPayload, type PoliceOfficer } from "@/api/abasareService";
import { NumberedFormModal, FormStep, formInputClass } from "./NumberedFormModal";

type OfficerTab = "active" | "suspended";

const emptyForm: OfficerPayload = { name: "", phone: "", email: "" };

const OfficerFormModal = ({
  officer,
  isOpen,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  officer: PoliceOfficer | null;
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (data: OfficerPayload) => void;
}) => {
  const [form, setForm] = useState<OfficerPayload>(emptyForm);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    setForm(
      officer
        ? { name: officer.name, phone: officer.phone, email: officer.email || "" }
        : emptyForm
    );
  }, [isOpen, officer]);

  const set = (k: keyof OfficerPayload) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (error) setError("");
  };

  const submit = () => {
    if (!form.name.trim()) return setError("Full name is required.");
    if (!/^\+?\d{9,15}$/.test(form.phone.replace(/\s+/g, ""))) return setError("Enter a valid phone number, e.g. +250788000000.");
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError("Enter a valid email address.");
    onSubmit({
      name: form.name.trim(),
      phone: form.phone.replace(/\s+/g, ""),
      email: form.email?.trim() || "",
    });
  };

  return (
    <NumberedFormModal
      isOpen={isOpen}
      title={officer ? "Edit Police Officer" : "Add Police Officer"}
      isSubmitting={isSubmitting}
      submitLabel={officer ? "Save Changes" : "Add Officer"}
      submittingLabel="Saving..."
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormStep n={1} htmlFor="officer-name" label={<>Names <span className="text-red-500">*</span></>}>
        <input id="officer-name" value={form.name} onChange={set("name")} className={formInputClass} placeholder="e.g. Jean Mugabo" />
      </FormStep>
      <FormStep n={2} htmlFor="officer-phone" label={<>Phone number <span className="text-red-500">*</span></>}>
        <input id="officer-phone" value={form.phone} onChange={set("phone")} className={formInputClass} placeholder="+250788000000" />
      </FormStep>
      <FormStep n={3} htmlFor="officer-email" label="Email (optional)">
        <input id="officer-email" type="email" value={form.email} onChange={set("email")} className={formInputClass} placeholder="officer@police.gov.rw" />
      </FormStep>
      {!officer && (
        <FormStep n={4}>
          <div className="text-[12px] text-[#444746] leading-relaxed">
            A temporary password is created automatically and sent by SMS{form.email ? " and email" : ""}. They set their own password at first login.
          </div>
        </FormStep>
      )}
    </NumberedFormModal>
  );
};

// Police station admin: add, update, suspend and delete the officers of their station.
const PoliceOfficersManagement = () => {
  const { toast } = useToast();
  const [tab, setTab] = useState<OfficerTab>("active");
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PoliceOfficer | null>(null);
  const [toDelete, setToDelete] = useState<PoliceOfficer | null>(null);
  const [pending, setPending] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["police-officers"],
    queryFn: () => abasareApi.officers(),
  });

  const officers = data?.officers || [];
  const activeCount = officers.filter((o) => o.status !== "suspended").length;
  const suspendedCount = officers.length - activeCount;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return officers
      .filter((o) => (tab === "suspended" ? o.status === "suspended" : o.status !== "suspended"))
      .filter((o) => !q || [o.name, o.phone, o.email].some((v) => String(v || "").toLowerCase().includes(q)));
  }, [officers, tab, search]);

  const run = async (fn: () => Promise<any>, ok: string, fail: string, after?: () => void) => {
    setPending(true);
    try {
      const res = await fn();
      toast({ variant: "success", title: ok, description: res?.message });
      after?.();
      refetch();
    } catch (err: any) {
      toast({ variant: "destructive", title: fail, description: apiErrorMessage(err, fail) });
    } finally {
      setPending(false);
    }
  };

  const handleSubmit = (payload: OfficerPayload) =>
    editing
      ? run(() => abasareApi.updateOfficer(editing.id, payload), "Officer Updated", "Update Failed", () => setFormOpen(false))
      : run(() => abasareApi.createOfficer(payload), "Officer Added", "Could Not Add Officer", () => setFormOpen(false));

  return (
    <div className="w-full bg-white space-y-0">
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb title="Police Officers">
          <Button
            size="sm"
            className="bg-[#2478b8] hover:bg-[#1b6296] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <span>Add Officer</span>
          </Button>
        </PageHeaderBreadcrumb>
      </div>

      <div className="w-full bg-white border-t border-slate-200">
        <TableTabs<OfficerTab>
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { key: "active", label: "Active", count: activeCount || undefined },
            { key: "suspended", label: "Suspended", count: suspendedCount || undefined },
          ]}
        />

        <StudioFilterBar
          categories={[]}
          searchTerm={search}
          searchPlaceholder="Search by name, phone or email..."
          onSearchChange={setSearch}
          onClearAll={() => setSearch("")}
        />

        {isLoading ? (
          <div className="py-6 space-y-3">
            <Skeleton className="h-9 w-full rounded-none" />
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-none" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-900">Could not load police officers</h3>
            <p className="text-xs text-slate-500 mt-1">{apiErrorMessage(error, "Please try refreshing the page.")}</p>
          </div>
        ) : rows.length === 0 ? (
          <CharacterIllustration
            type="users"
            title={tab === "suspended" ? "No suspended officers" : "No police officers found"}
            description={search ? "No officers match your search." : "Add police officers to give them access to Abasare."}
          />
        ) : (
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[800px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans pl-2">Officer</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Contact</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Email</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans whitespace-nowrap">Date Added</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans text-right pr-2">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((o) => (
                  <TableRow key={o.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                    <TableCell className="py-3 pl-2">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8 border border-slate-200">
                          <AvatarImage src={o.profile_photo || undefined} />
                          <AvatarFallback className="p-0 bg-transparent border-none">
                            <DefaultAvatarSVG className="w-full h-full" />
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 font-sans">{o.name}</p>
                          {o.is_station_admin && <p className="text-[11px] text-slate-500">Police admin</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{o.phone || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans">{o.email || "—"}</TableCell>
                    <TableCell className="py-3 text-xs text-slate-700 font-sans whitespace-nowrap">
                      {format(new Date(o.created_at), "MMM dd, yyyy 'at' hh:mm a")}
                    </TableCell>
                    <TableCell className="text-right pr-2 py-3">
                      {!o.is_station_admin && (
                        <CustomDropdown
                          widthClass="w-48"
                          trigger={
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          }
                          items={[
                            {
                              label: "Edit Officer",
                              onClick: () => {
                                setEditing(o);
                                setFormOpen(true);
                              },
                            },
                            o.status === "suspended"
                              ? { label: "Activate Officer", onClick: () => run(() => abasareApi.updateOfficer(o.id, { status: "active" }), "Officer Activated", "Update Failed") }
                              : { label: "Suspend Officer", onClick: () => run(() => abasareApi.updateOfficer(o.id, { status: "suspended" }), "Officer Suspended", "Update Failed") },
                            { label: "Delete Officer", danger: true, onClick: () => setToDelete(o) },
                          ]}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <OfficerFormModal
        officer={editing}
        isOpen={formOpen}
        isSubmitting={pending}
        onClose={() => !pending && setFormOpen(false)}
        onSubmit={handleSubmit}
      />

      <AlertDialog open={!!toDelete} onOpenChange={(open) => !open && !pending && setToDelete(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-red-600">Delete Officer?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500 leading-relaxed">
              <span className="font-semibold text-slate-800">{toDelete?.name}</span> will lose access and their account will be deleted. This cannot be undone.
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
                run(() => abasareApi.deleteOfficer(toDelete!.id), "Officer Deleted", "Delete Failed", () => setToDelete(null));
              }}
              className="h-8 text-xs bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5"
            >
              {pending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Delete</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PoliceOfficersManagement;
