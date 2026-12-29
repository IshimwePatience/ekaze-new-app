import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { TableTabs } from "@/components/common/TableTabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Users,
  User,
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  Ban,
  UserCheck,
  Shield,
  Building2,
  Briefcase,
  HardHat,
  Plus,
  MapPin,
  Filter,
  MoreVertical,
  Pencil,
  Trash2,
  X,
  ChevronDown,
  CreditCard,
  Loader2,
} from "lucide-react";
import {
  CardPaymentModal,
  formatCardValidityRange,
} from "@/components/common/CardPaymentModal";
import { useCardPaymentFlow, isDriverCardPaid } from "@/hooks/useCardPaymentFlow";

import { CreateUserFormPage } from "./CreateUserFormPage";
import { EditUserFormPage } from "./EditUserFormPage";
import { ViewUserFormPage } from "./ViewUserFormPage";
import { CompanyRegisterWorkerPage } from "../company/CompanyRegisterWorkerPage";
import { companyApi } from "@/api/companyService";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useUsers,
  useUserStatistics,
  useUsersByRole,
  useUsersByStatus,
  useDeleteUser,
  userKeys,
} from "@/hooks/useUsers";
import AssignJurisdictionModal from "./AssignJurisdictionModal";
import type { User as UserType } from "@/types/user.types";
import UserDetailsModal from "./UserDetailsModal";
import CreateUserModal from "./CreateUserModal";
import EditUserModal from "./EditUserModal";
import { useLanguage } from "@/contexts/LanguageContext";
import { StudioFilterBar, FilterCategory } from "@/components/common/StudioFilterBar";
import { YouTubeStudioPagination } from "@/components/common/YouTubeStudioPagination";
import { DefaultAvatarSVG } from "@/components/common/DefaultAvatarSVG";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { TableBulkActionBar, PinnedIndicator, useTablePin } from "@/components/common/TableBulkActionBar";

const UserManagement = () => {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");

  useEffect(() => {
    const q = searchParams.get("search");
    if (q) {
      setSearchTerm(q);
    }
  }, [searchParams]);

  const [statusFilter, setStatusFilter] = useState("all");
  const [verifiedFilter, setVerifiedFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [cardPaidFilter, setCardPaidFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"companies" | "workers" | "admins" | "police">(() => {
    const requested = sessionStorage.getItem("admin_users_initial_tab");
    if (requested === "companies" || requested === "workers" || requested === "admins" || requested === "police") {
      sessionStorage.removeItem("admin_users_initial_tab");
      return requested;
    }
    return "companies";
  });
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [modalInitialTab, setModalInitialTab] = useState<string>("info");

  useEffect(() => {
    const userIdParam = searchParams.get("user_id");
    const openLogsParam = searchParams.get("open_logs");
    if (userIdParam) {
      const parsedId = parseInt(userIdParam, 10);
      if (!isNaN(parsedId)) {
        setSelectedUserId(parsedId);
        setModalInitialTab(openLogsParam === "true" ? "activity" : "info");
        setIsDetailsModalOpen(true);
      }
    }
  }, [searchParams]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedCreateRole, setSelectedCreateRole] = useState<string>("employer");
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserType | null>(null);
  const [isDriverSubmitting, setIsDriverSubmitting] = useState(false);
  const deleteUserMutation = useDeleteUser();
  const {
    cardPayment,
    closeCardPayment,
    cardPayPhone,
    setCardPayPhone,
    cardPayStatus,
    cardPayMessage,
    isGeneratingCards,
    openPrintCards,
    requestCards,
    handlePayForCards,
  } = useCardPaymentFlow(() => setSelectedUserIds([]));
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const [activeFilterCategory, setActiveFilterCategory] = useState<string | null>(null);

  const { data: allUsersData, isLoading: isLoadingAll } = useUsers(currentPage, {
    search: searchTerm || undefined,
    role: activeTab === 'companies' ? 'company' : activeTab === 'workers' ? 'worker' : activeTab === 'police' ? 'police' : 'admin',
    status: statusFilter !== 'all' ? statusFilter : undefined,
    is_verified: activeTab !== 'admins' && activeTab !== 'police' ? (verifiedFilter === 'true' ? true : verifiedFilter === 'false' ? false : undefined) : undefined,
    district: locationFilter !== 'all' ? locationFilter : undefined,
    card_paid: activeTab === 'workers' && cardPaidFilter !== 'all' ? cardPaidFilter : undefined,
    company_id: activeTab === 'workers' && companyFilter !== 'all' ? companyFilter : undefined,
    per_page: perPage,
  });

  const { isPinned, togglePinIds, areAllPinned, sortWithPinned, pinFilterProps } = useTablePin(`admin_users_${activeTab}`);

  const { data: statisticsData } = useUserStatistics();

  // Role-based count queries for the tabs (also feeds all companies for Driver filter)
  const { data: companiesData, isLoading: isLoadingCompanies } = useUsersByRole('company', {
    per_page: 500,
  });

  const { data: workersData, isLoading: isLoadingWorkers } = useUsersByRole('worker', {
    per_page: 1,
  });

  const { data: adminsData, isLoading: isLoadingAdmins } = useUsersByRole('admin', {
    per_page: 1,
  });

  const { data: policeData } = useUsersByRole('police', {
    per_page: 1,
  });

  const handleTabChange = (value: "companies" | "workers" | "admins" | "police") => {
    setActiveTab(value);
    setCardPaidFilter("all");
    setCompanyFilter("all");
    if (value === "admins" || value === "police") setVerifiedFilter("all");
    setCurrentPage(1);
    setSelectedUserIds([]);
  };

  const handleViewDetails = (userId: number) => {
    setSelectedUserId(userId);
    setIsDetailsModalOpen(true);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setSelectedUserIds([]);
  };

  const handlePerPageChange = (value: string) => {
    setPerPage(parseInt(value));
    setCurrentPage(1);
    setSelectedUserIds([]);
  };

  const getCurrentData = () => {
    return allUsersData?.data;
  };

  const currentData = getCurrentData();
  const rawUsers = currentData?.data || [];
  const users = sortWithPinned(rawUsers, (u: any) => u.id);

  const pagination = currentData ? {
    current_page: currentData.current_page,
    last_page: currentData.last_page,
    per_page: currentData.per_page,
    total: currentData.total,
    from: (currentData.current_page - 1) * currentData.per_page + 1,
    to: Math.min(currentData.current_page * currentData.per_page, currentData.total),
  } : null;

  const isLoading = () => {
    return isLoadingAll;
  };

  const getStatusText = (status: string): string => {
    const statusMap: Record<string, string> = {
      active: t("admin.userManagement.active"),
      pending: t("admin.userManagement.pending"),
      suspended: t("admin.userManagement.suspended_badge"),
      inactive: t("admin.userManagement.inactive_badge"),
    };
    return statusMap[status] || status;
  };

  const getRoleText = (role: string): string => {
    const roleMap: Record<string, string> = {
      admin: t("admin.userManagement.admin"),
      company: t("admin.userManagement.company"),
      worker: "Driver",
      employer: t("admin.userManagement.employer"),
    };
    return roleMap[role] || role;
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      active: "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-400",
      pending: "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-400",
      suspended: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-400",
      inactive: "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-950 dark:text-gray-400",
    };
    return styles[status] || "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-400";
  };


  const getRoleBadge = (role: string) => {
    const styles: Record<string, string> = {
      admin: "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950 dark:text-purple-400",
      company: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-400",
      worker: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-400",
      employer: "bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950 dark:text-cyan-400",
    };
    return styles[role] || "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-400";
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return Shield;
      case "company":
        return Building2;
      case "employer":
        return Briefcase;
      case "worker":
        return HardHat;
      default:
        return Users;
    }
  };

  const statistics = statisticsData?.data;

  const tabsConfig = [
    { key: "all", label: t("admin.userManagement.allUsers"), count: statistics?.total },
    { key: "active", label: t("admin.userManagement.active_tab"), count: statistics?.by_status?.active },
    { key: "pending", label: t("admin.userManagement.pending_tab"), count: statistics?.by_status?.pending },
    { key: "suspended", label: t("admin.userManagement.suspended_tab"), count: statistics?.by_status?.suspended },
    { key: "companies", label: t("admin.userManagement.companies"), count: statistics?.by_role?.company },
    { key: "admins", label: t("admin.userManagement.admins"), count: statistics?.by_role?.admin },
    { key: "workers", label: "Drivers", count: statistics?.by_role?.worker },
  ];

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUserIds(users.map((u) => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleToggleSelectUser = (id: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };



  // Pagination component (YouTube Studio style matching Image 1)
  const Pagination = () => {
    if (!pagination || pagination.last_page <= 1) return null;

    return (
      <div className="flex items-center justify-end gap-6 px-4 py-2.5 border-t border-slate-200 bg-white text-xs text-slate-600 font-medium">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <Select value={perPage.toString()} onValueChange={handlePerPageChange}>
            <SelectTrigger className="h-7 border-none bg-transparent shadow-none text-xs font-semibold focus:ring-0 px-1 gap-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl border border-slate-200">
              <SelectItem value="10" className="text-xs">10</SelectItem>
              <SelectItem value="20" className="text-xs">20</SelectItem>
              <SelectItem value="30" className="text-xs">30</SelectItem>
              <SelectItem value="50" className="text-xs">50</SelectItem>
              <SelectItem value="100" className="text-xs">100</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          {pagination.from}–{pagination.to} of {pagination.total}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => handlePageChange(1)}
            disabled={pagination.current_page === 1}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 disabled:opacity-30"
            title="First page"
          >
            ‹‹
          </button>
          <button
            onClick={() => handlePageChange(pagination.current_page - 1)}
            disabled={pagination.current_page === 1}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 disabled:opacity-30"
            title="Previous page"
          >
            ‹
          </button>
          <button
            onClick={() => handlePageChange(pagination.current_page + 1)}
            disabled={pagination.current_page === pagination.last_page}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 disabled:opacity-30"
            title="Next page"
          >
            ›
          </button>
          <button
            onClick={() => handlePageChange(pagination.last_page)}
            disabled={pagination.current_page === pagination.last_page}
            className="p-1 hover:bg-slate-100 rounded text-slate-700 disabled:opacity-30"
            title="Last page"
          >
            ››
          </button>
        </div>
      </div>
    );
  };

  const companySelectList = (() => {
    const companyRecords: any[] = Array.isArray(companiesData?.data?.data)
      ? companiesData.data.data
      : [];
    const map = new Map<number, { name: string; category: string }>();
    companyRecords.forEach((c: any) => {
      const cid = Number(c?.company?.id ?? c?.company_id);
      const cname = c?.company?.company_name || c?.name;
      if (cid && cname) {
        map.set(cid, { name: String(cname), category: c?.company?.company_category || "heavy_truck" });
      }
    });
    return Array.from(map.entries())
      .map(([id, v]) => ({ id, name: v.name, category: v.category }))
      .sort((a, b) => a.name.localeCompare(b.name));
  })();

  const handleAdminCreateDriver = async (formData: any) => {
    setIsDriverSubmitting(true);
    try {
      await companyApi.createNewWorker(formData);
      toast({
        variant: "success",
        title: "Driver Registered",
        description: "Driver has been registered successfully.",
      });
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      setIsCreateModalOpen(false);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Registration Failed",
        description: err?.response?.data?.message || err?.message || "Failed to register driver.",
      });
    } finally {
      setIsDriverSubmitting(false);
    }
  };

  const handleAdminUpdateDriver = async (formData: any) => {
    const workerId = Number((editingUser as any)?.worker_id || (editingUser as any)?.worker?.id);
    if (!workerId) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Worker record ID not found for this driver.",
      });
      return;
    }
    setIsDriverSubmitting(true);
    try {
      const pastExperiencesRaw = formData.past_experiences || formData.work_experiences;
      const pastExperiencesStr = Array.isArray(pastExperiencesRaw)
        ? JSON.stringify(pastExperiencesRaw)
        : pastExperiencesRaw;

      await companyApi.updateWorker(workerId, {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        email: formData.email ?? "",
        gender: formData.gender,
        date_of_birth: formData.date_of_birth,
        national_id: formData.national_id,
        passport_number: formData.passport_number,
        registration_document_type: formData.registration_document_type,
        photo: formData.photo,
        profile_photo: formData.photo,
        company_id: formData.company_id ?? "",
        education_level: formData.education_level,
        education_option: formData.education_option,
        education_field: formData.education_field,
        driving_licence_type: formData.driving_licence_type,
        driving_licence_number: formData.driving_licence_number,
        driving_licence_expiry: formData.driving_licence_expiry,
        past_experiences: pastExperiencesStr,
        work_experiences: pastExperiencesStr,
        district: formData.district,
        sector: formData.sector,
        province: formData.province,
        experience_level: formData.experience_level,
      } as any);
      toast({
        variant: "success",
        title: "Driver Updated",
        description: "Driver details updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      setEditingUser(null);
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: err?.response?.data?.message || "Failed to update driver details.",
      });
    } finally {
      setIsDriverSubmitting(false);
    }
  };

  if (isCreateModalOpen) {
    if (selectedCreateRole === "worker") {
      return (
        <CompanyRegisterWorkerPage
          showCompanySelect
          companiesList={companySelectList}
          onBack={() => setIsCreateModalOpen(false)}
          onSubmit={handleAdminCreateDriver}
          isLoading={isDriverSubmitting}
        />
      );
    }
    return (
      <CreateUserFormPage
        defaultRole={selectedCreateRole}
        onBack={() => setIsCreateModalOpen(false)}
      />
    );
  }

  if (editingUser) {
    if (String(editingUser.role || "").toLowerCase() === "worker") {
      return (
        <CompanyRegisterWorkerPage
          initialWorker={{
            ...editingUser,
            id: (editingUser as any).worker_id || (editingUser as any).worker?.id || editingUser.id,
            worker_id: (editingUser as any).worker_id || (editingUser as any).worker?.id,
            user_id: editingUser.id,
            company_id: (editingUser as any).company_id ?? (editingUser as any).worker?.company_id ?? "",
            user: editingUser,
          }}
          showCompanySelect
          companiesList={companySelectList}
          initialCompanyId={(editingUser as any).company_id ?? (editingUser as any).worker?.company_id ?? ""}
          onBack={() => setEditingUser(null)}
          onSubmit={handleAdminUpdateDriver}
          isLoading={isDriverSubmitting}
        />
      );
    }
    return <EditUserFormPage user={editingUser} onBack={() => setEditingUser(null)} />;
  }

  if (isDetailsModalOpen && selectedUserId) {
    const selectedUser = users.find((u) => String(u.id) === String(selectedUserId));
    const isSelectedDriver =
      String(selectedUser?.role || "").toLowerCase() === "worker" ||
      (!selectedUser && activeTab === "workers");

    if (isSelectedDriver && selectedUser) {
      return (
        <CompanyRegisterWorkerPage
          initialWorker={{
            ...selectedUser,
            id: (selectedUser as any).worker_id || (selectedUser as any).worker?.id || selectedUser.id,
            worker_id: (selectedUser as any).worker_id || (selectedUser as any).worker?.id,
            user_id: selectedUser.id,
            company_id: (selectedUser as any).company_id ?? (selectedUser as any).worker?.company_id ?? "",
            user: selectedUser,
          }}
          showCompanySelect
          companiesList={companySelectList}
          initialCompanyId={(selectedUser as any).company_id ?? (selectedUser as any).worker?.company_id ?? ""}
          readOnly
          onBack={() => {
            setIsDetailsModalOpen(false);
            setSelectedUserId(null);
          }}
        />
      );
    }

    return (
      <ViewUserFormPage
        user={selectedUser}
        userId={selectedUserId}
        onBack={() => {
          setIsDetailsModalOpen(false);
          setSelectedUserId(null);
        }}
        onEdit={() => {
          setIsDetailsModalOpen(false);
          if (selectedUser) {
            setEditingUser(selectedUser);
          }
        }}
      />
    );
  }

  return (
    <div className="w-full bg-white space-y-0">
      {/* Top Header */}
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb title={t("admin.userManagement.title")}>
          <CustomDropdown
            widthClass="w-48"
            trigger={
              <Button
                size="sm"
                className="bg-[#2478b8] hover:bg-[#1b6296] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t("admin.userManagement.addNewUser")}</span>
                <ChevronDown className="w-3.5 h-3.5 stroke-[2.25]" />
              </Button>
            }
            items={[
              { id: "worker", label: "Driver", onClick: () => { setSelectedCreateRole("worker"); setIsCreateModalOpen(true); } },
              { id: "company", label: "Company", onClick: () => { setSelectedCreateRole("company"); setIsCreateModalOpen(true); } },
              { id: "admin", label: "Super Admin", onClick: () => { setSelectedCreateRole("admin"); setIsCreateModalOpen(true); } },
              { id: "police_admin", label: "Police Admin", onClick: () => { setSelectedCreateRole("police_admin"); setIsCreateModalOpen(true); } },
              { id: "police", label: "Police", onClick: () => { setSelectedCreateRole("police"); setIsCreateModalOpen(true); } },
            ]}
          />
        </PageHeaderBreadcrumb>
      </div>

      {/* Main YouTube Studio Styled Content Layout */}
      <div className="w-full bg-white border-t border-slate-200">
        {/* Tabs: Companies, Drivers, Super Admins & Police */}
        <TableTabs
          activeTab={activeTab}
          onChange={handleTabChange}
          tabs={[
            {
              key: "companies",
              label: "Companies",
              count: companiesData?.data?.total ?? statisticsData?.data?.roles?.company ?? 0,
            },
            {
              key: "workers",
              label: "Drivers",
              count: workersData?.data?.total ?? statisticsData?.data?.roles?.worker ?? 0,
            },
            {
              key: "admins",
              label: "Super Admins",
              count: adminsData?.data?.total ?? statisticsData?.data?.roles?.admin ?? 0,
            },
            {
              key: "police",
              label: "Police",
              count: policeData?.data?.total ?? 0,
            },
          ]}
        />

        {/* YouTube Studio Filter & Active Chips Line (White & Blue) */}
        {selectedUserIds.length === 0 ? (
          <StudioFilterBar
            {...pinFilterProps}
            categories={(() => {
              const districtList = Array.from(
                new Set([
                  "Gasabo",
                  "Kicukiro",
                  "Nyarugenge",
                  "Bugesera",
                  "Burera",
                  "Gakenke",
                  "Gatsibo",
                  "Gicumbi",
                  "Gisagara",
                  "Huye",
                  "Kamonyi",
                  "Karongi",
                  "Kayonza",
                  "Kirehe",
                  "Muhanga",
                  "Musanze",
                  "Ngoma",
                  "Ngororero",
                  "Nyabihu",
                  "Nyagatare",
                  "Nyamagabe",
                  "Nyamasheke",
                  "Nyanza",
                  "Nyaruguru",
                  "Rubavu",
                  "Ruhango",
                  "Rulindo",
                  "Rusizi",
                  "Rutsiro",
                  "Rwamagana",
                  ...users.map((u: any) => u?.district).filter(Boolean),
                ])
              ).sort((a, b) => String(a).localeCompare(String(b)));

              const baseCategories: FilterCategory[] = [
                {
                  id: "status",
                  label: "Status",
                  options: [
                    { value: "all", label: "All Status" },
                    { value: "active", label: "Active" },
                    { value: "pending", label: "Pending" },
                    { value: "suspended", label: "Suspended" },
                  ],
                },
                ...(activeTab !== "admins" && activeTab !== "police"
                  ? [
                      {
                        id: "verified",
                        label: "Verified",
                        options: [
                          { value: "all", label: "All" },
                          { value: "true", label: "Verified" },
                          { value: "false", label: "Unverified" },
                        ],
                      },
                    ]
                  : []),
                {
                  id: "location",
                  label: "Location",
                  options: [
                    { value: "all", label: "All Locations" },
                    ...districtList.map((d) => ({ value: String(d), label: String(d) })),
                  ],
                },
              ];

              if (activeTab === "workers") {
                const companyRecords: any[] = Array.isArray(companiesData?.data?.data)
                  ? companiesData.data.data
                  : [];
                const companyOptionsMap = new Map<string, string>();
                companyRecords.forEach((c: any) => {
                  const cid = c?.company?.id ?? c?.company_id;
                  const cname = c?.company?.company_name || c?.name;
                  if (cid && cname) {
                    companyOptionsMap.set(String(cid), String(cname));
                  }
                });
                const companyFilterOptions = Array.from(companyOptionsMap.entries())
                  .map(([value, label]) => ({ value, label }))
                  .sort((a, b) => a.label.localeCompare(b.label));

                baseCategories.splice(1, 0,
                  {
                    id: "company",
                    label: "Company",
                    searchable: true,
                    options: [
                      { value: "all", label: "All Companies" },
                      { value: "none", label: "No Company" },
                      ...companyFilterOptions,
                    ],
                  },
                  {
                    id: "card_paid",
                    label: "Card Generated",
                    options: [
                      { value: "all", label: "All" },
                      { value: "true", label: "Yes" },
                      { value: "false", label: "No" },
                    ],
                  }
                );
              }

              return baseCategories;
            })()}
            activeFilters={{
              status: statusFilter,
              ...(activeTab === "workers"
                ? { company: companyFilter, card_paid: cardPaidFilter }
                : {}),
              ...(activeTab !== "admins" && activeTab !== "police" ? { verified: verifiedFilter } : {}),
              location: locationFilter,
            }}
            onFilterChange={(catId, val) => {
              if (catId === "status") setStatusFilter(val);
              if (catId === "company") setCompanyFilter(val);
              if (catId === "card_paid") setCardPaidFilter(val);
              if (catId === "verified") setVerifiedFilter(val);
              if (catId === "location") setLocationFilter(val);
              setCurrentPage(1);
            }}
            searchTerm={searchTerm}
            searchPlaceholder={
              activeTab === "companies"
                ? "Search in Companies..."
                : activeTab === "workers"
                  ? "Search in Drivers..."
                  : activeTab === "police"
                    ? "Search in Police..."
                    : "Search in Super Admins..."
            }
            onSearchChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            onClearAll={() => {
              setSearchTerm("");
              setStatusFilter("all");
              setCompanyFilter("all");
              setCardPaidFilter("all");
              setVerifiedFilter("all");
              setLocationFilter("all");
              setCurrentPage(1);
            }}
          />
        ) : (() => {
          const selectedDrivers = activeTab === "workers"
            ? users.filter((u: any) => selectedUserIds.includes(u.id) && u.worker_id)
            : [];
          const paidIds = selectedDrivers.filter(isDriverCardPaid).map((u: any) => Number(u.worker_id));
          const unpaidIds = selectedDrivers.filter((u: any) => !isDriverCardPaid(u)).map((u: any) => Number(u.worker_id));

          return (
            <TableBulkActionBar
              selectedCount={selectedUserIds.length}
              totalCount={users.length}
              allSelected={selectedUserIds.length === users.length}
              onClearSelection={() => setSelectedUserIds([])}
              onToggleSelectAll={() => handleSelectAll(selectedUserIds.length < users.length)}
              allPinned={areAllPinned(selectedUserIds)}
              onTogglePin={() => togglePinIds(selectedUserIds)}
              paidCardIds={activeTab === "workers" ? paidIds : []}
              unpaidCardIds={activeTab === "workers" ? unpaidIds : []}
              isLoadingCards={isGeneratingCards}
              onGetCards={(ids) => openPrintCards(ids)}
              onGenerateCards={(ids) => requestCards(ids, true)}
            />
          );
        })()}

        {/* Table Content Section (Flat YouTube Studio Table) */}
        {isLoading() ? (
          <div className="py-6 space-y-3">
            <Skeleton className="h-9 w-full rounded-none" />
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-none" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <CharacterIllustration
            type="users"
            title={t("admin.userManagement.noUsersFound")}
            description={
              searchTerm || statusFilter !== "all" || verifiedFilter !== "all" || locationFilter !== "all" || cardPaidFilter !== "all" || companyFilter !== "all"
                ? t("admin.userManagement.noUsersMatch")
                : t("admin.userManagement.noUsersRegistered")
            }
            action={
              (searchTerm || statusFilter !== "all" || verifiedFilter !== "all" || locationFilter !== "all" || cardPaidFilter !== "all" || companyFilter !== "all") ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm("");
                    setStatusFilter("all");
                    setCompanyFilter("all");
                    setCardPaidFilter("all");
                    setVerifiedFilter("all");
                    setLocationFilter("all");
                    setCurrentPage(1);
                  }}
                  className="rounded-lg border-slate-300 font-medium text-xs h-9"
                >
                  {t("admin.userManagement.clearFilters")}
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedCreateRole(
                      activeTab === "companies" ? "company" : activeTab === "workers" ? "worker" : activeTab === "police" ? "police" : "admin"
                    );
                    setIsCreateModalOpen(true);
                  }}
                  className="bg-[#2478b8] hover:bg-[#1b6296] text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-2xs cursor-pointer"
                >
                  <span>
                    {activeTab === "admins"
                      ? "Add Super Admin"
                      : activeTab === "police"
                        ? "Add Police"
                      : activeTab === "workers"
                        ? "Add Driver"
                        : t("admin.userManagement.addNewUser")}
                  </span>
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[750px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="w-10 pl-2">
                    <Checkbox
                      checked={users.length > 0 && selectedUserIds.length === users.length}
                      onCheckedChange={(checked) => handleSelectAll(!!checked)}
                      className="border-slate-400 rounded-[3px]"
                    />
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">
                    {activeTab === "companies" ? "Company" : activeTab === "workers" ? "Driver" : activeTab === "police" ? "Police" : "Super Admin"}
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">Email</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">{t("admin.userManagement.contact")}</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">
                    {activeTab === "companies" ? "Workers" : activeTab === "workers" ? "Company" : "Role"}
                  </TableHead>
                  {activeTab === "workers" && (
                    <TableHead className="text-xs font-semibold text-slate-900 font-sans">
                      Card Generated
                    </TableHead>
                  )}
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">{t("admin.userManagement.status")}</TableHead>
                  {activeTab !== "admins" && activeTab !== "police" && (
                    <TableHead className="text-xs font-semibold text-slate-900 font-sans">{t("admin.userManagement.verified")}</TableHead>
                  )}
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans">{t("admin.userManagement.location")}</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans text-right pr-2">{t("admin.userManagement.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user: any) => {
                  const isSelected = selectedUserIds.includes(user.id);
                  return (
                    <TableRow
                      key={user.id}
                      className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${isSelected ? "bg-blue-50/50" : ""
                        }`}
                    >
                      <TableCell className="pl-2">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleSelectUser(user.id)}
                          className="border-slate-400 rounded-[3px]"
                        />
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 border border-slate-200">
                            <AvatarImage src={user.profile_photo || undefined} />
                            <AvatarFallback className="p-0 bg-transparent border-none">
                              <DefaultAvatarSVG className="w-full h-full" />
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-semibold text-slate-900 font-sans">
                              {activeTab === "companies" ? (user.company_name || user.name) : user.name}
                            </p>
                            {isPinned(user.id) && <PinnedIndicator />}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        <p className="text-xs font-normal text-slate-700 font-sans">{user.email || "—"}</p>
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="text-xs">
                          <p className="text-xs font-normal text-slate-700 font-sans">{user.phone || "—"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="py-3">
                        {activeTab === "companies" ? (
                          <span className="text-xs font-normal text-slate-600 font-sans">
                            {user.workers_count ?? 0}
                          </span>
                        ) : activeTab === "workers" ? (
                          <span className="text-xs font-normal text-slate-700 font-sans">
                            {user.company_name || "—"}
                          </span>
                        ) : (
                          <span className="text-xs font-normal text-slate-700 font-sans">
                            {activeTab === "police" ? (user.is_station_admin ? "Police Admin" : "Police") : "Super Admin"}
                          </span>
                        )}
                      </TableCell>
                      {activeTab === "workers" && (
                        <TableCell className="py-3 whitespace-nowrap">
                          {isDriverCardPaid(user) ? (
                            <div className="text-xs font-sans">
                              <div className="font-medium text-slate-800">Yes</div>
                              <div className="text-[11px] text-slate-500">
                                Valid: {formatCardValidityRange(user.card_paid_at, user.updated_at || user.created_at)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs font-normal text-slate-700 font-sans">No</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="py-3">
                        <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize">
                          {getStatusText(user.status)}
                        </span>
                      </TableCell>
                      {activeTab !== "admins" && activeTab !== "police" && (
                      <TableCell className="py-3">
                        {["admin", "police", "supervisor"].includes(user.role?.toLowerCase()) ? (
                          <span className="text-xs font-semibold text-slate-400 font-sans">N/A</span>
                        ) : user.is_verified ? (
                          <div className="flex items-center gap-1 text-slate-900 font-semibold text-xs font-sans">
                            <CheckCircle2 className="w-3.5 h-3.5 text-slate-700" />
                            <span>{t("admin.userManagement.verified_yes")}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-slate-500 font-semibold text-xs font-sans">
                            <XCircle className="w-3.5 h-3.5 text-slate-400" />
                            <span>{t("admin.userManagement.verified_no")}</span>
                          </div>
                        )}
                      </TableCell>
                      )}
                      <TableCell className="text-xs text-slate-900 font-semibold font-sans py-3">
                        {user.district || t("admin.userManagement.notAvailable")}
                      </TableCell>
                      <TableCell className="text-right pr-2 py-3">
                        <CustomDropdown
                          widthClass="w-44"
                          trigger={
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          }
                          items={[
                            { label: "View Details", onClick: () => handleViewDetails(user.id) },
                            ...(activeTab === "workers" && user.worker_id
                              ? [
                                  {
                                    label: isDriverCardPaid(user) ? "Get Card" : "Generate Card",
                                    onClick: () => {
                                      if (isDriverCardPaid(user)) {
                                        openPrintCards([Number(user.worker_id)]);
                                      } else {
                                        requestCards([Number(user.worker_id)], false);
                                      }
                                    },
                                  },
                                ]
                              : []),
                            { label: "Logs", onClick: () => window.open(`/user-logs?user_id=${user.id}`, "_blank") },
                            { label: "Edit User", onClick: () => setEditingUser(user) },
                            "separator",
                            { label: "Delete User", danger: true, onClick: () => setUserToDelete(user) },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {pagination && (
          <YouTubeStudioPagination
            currentPage={pagination.current_page}
            lastPage={pagination.last_page}
            perPage={perPage}
            total={pagination.total}
            onPageChange={handlePageChange}
            onPerPageChange={(val) => handlePerPageChange(val.toString())}
          />
        )}
      </div>

      {/* User Details Modal */}
      <UserDetailsModal
        userId={selectedUserId}
        isOpen={isDetailsModalOpen}
        initialTab={modalInitialTab}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedUserId(null);
        }}
      />

      {/* Edit User Modal */}
      <EditUserModal
        isOpen={!!editingUser}
        onClose={() => setEditingUser(null)}
        user={editingUser}
      />

      {/* Delete User Confirmation Dialog */}
      <Dialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong className="text-slate-900">{userToDelete?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="outline" size="sm" onClick={() => setUserToDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (userToDelete) {
                  deleteUserMutation.mutate(userToDelete.id, {
                    onSuccess: () => setUserToDelete(null),
                  });
                }
              }}
              disabled={deleteUserMutation.isPending}
            >
              {deleteUserMutation.isPending ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CardPaymentModal
        cardPayment={cardPayment}
        cardPayPhone={cardPayPhone}
        onCardPayPhoneChange={setCardPayPhone}
        cardPayStatus={cardPayStatus}
        cardPayMessage={cardPayMessage}
        onClose={closeCardPayment}
        onPay={handlePayForCards}
      />
    </div>
  );
};

export default UserManagement;