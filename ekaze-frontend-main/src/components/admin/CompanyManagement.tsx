import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { TableTabs, tableTabBadgeClass, tableTabListClass, tableTabTriggerClass } from "@/components/common/TableTabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DefaultAvatarSVG } from "@/components/common/DefaultAvatarSVG";
import {
  CardPaymentModal,
  formatCardValidityRange,
} from "@/components/common/CardPaymentModal";
import { useCardPaymentFlow, isDriverCardPaid } from "@/hooks/useCardPaymentFlow";
import { useQueryClient } from "@tanstack/react-query";
import { companyApi } from "@/api/companyService";
import { useToast } from "@/hooks/use-toast";
import { userKeys } from "@/hooks/useUsers";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import {
  LayoutGrid,
  List,
  Building2,
  Users,
  CreditCard,
  Briefcase,
  ShieldCheck,
  CheckCircle2,
  Phone,
  Mail,
  UserCheck,
  Filter,
  MoreVertical,
  Eye,
  Receipt,
  Printer,
  Download,
  FileText,
  Activity,
  X,
  XCircle,
  Loader2,
} from "lucide-react";
import UserDetailsModal from "./UserDetailsModal";
import {
  useCompanies,
  useCompanyFullDetails,
} from "@/hooks/useCompanies";
import { useUsers } from "@/hooks/useUsers";
import { useEmployerFullDetails } from "@/hooks/useEmployers";
import type { Company } from "@/types/company.types";
import { useLanguage } from "@/contexts/LanguageContext";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import logo from "@/assets/reallogo.png";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { StudioFilterBar, type FilterCategory } from "@/components/common/StudioFilterBar";

// Exact 2-tone Blue Folder Icon matching user's uploaded reference image
const BlueFolderIcon = ({ className = "w-14 h-11" }: { className?: string }) => (
  <svg
    viewBox="0 0 64 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`drop-shadow-xs transition-transform duration-200 group-hover:scale-105 ${className}`}
  >
    {/* Back tab */}
    <path
      d="M4 8C4 5.79086 5.79086 4 8 4H22C24 4 25.5 5.2 27 7.5L30 12H4V8Z"
      fill="#1b6296"
    />
    {/* Front main body */}
    <rect
      x="2"
      y="11"
      width="60"
      height="35"
      rx="5"
      fill="#2478b8"
    />
    {/* Top flap highlight accent */}
    <path
      d="M2 15C2 12.7909 3.79086 11 6 11H58C60.2091 11 62 12.7909 62 15V16H2V15Z"
      fill="#4aa3df"
      fillOpacity="0.5"
    />
  </svg>
);

type ViewPath = "root" | "companies" | "employers" | "company-detail" | "employer-detail";

const CompanyManagement = () => {
  const { t } = useLanguage();
  const [currentPath, setCurrentPath] = useState<ViewPath>("root");
  const [selectedCompanyId, setSelectedCompanyId] = useState<number | null>(null);
  const [selectedCompanyName, setSelectedCompanyName] = useState<string>("");
  const [selectedCompanyWorkersCount, setSelectedCompanyWorkersCount] = useState<number>(0);

  const [selectedEmployerId, setSelectedEmployerId] = useState<number | null>(null);
  const [selectedEmployerName, setSelectedEmployerName] = useState<string>("");

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [companyActiveTab, setCompanyActiveTab] = useState<"workers" | "subscriptions">("workers");
  const [employerActiveTab, setEmployerActiveTab] = useState<"hired-workers" | "companies" | "subscriptions">("hired-workers");
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<number[]>([]);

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
  } = useCardPaymentFlow(() => setSelectedWorkerIds([]));
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const invalidatePaymentViews = () => {
    queryClient.invalidateQueries({ queryKey: ["company-full-details"] });
    queryClient.invalidateQueries({ queryKey: ["company-workers"] });
    queryClient.invalidateQueries({ queryKey: userKeys.all });
  };

  const handleVerifyPendingPayment = async (referenceId: string) => {
    try {
      const res = await companyApi.checkCardPaymentStatus(referenceId);
      const status = String(res?.payment_status || res?.status || "").toUpperCase();
      invalidatePaymentViews();
      if (status === "SUCCESSFUL") {
        toast({
          variant: "success",
          title: "Payment Confirmed",
          description: "Verified via MTN MoMo. Status updated to Paid & Verified and card unlocked.",
        });
      } else if (status === "FAILED") {
        toast({
          variant: "destructive",
          title: "Payment Failed",
          description: res?.reason || "MTN MoMo confirmed this payment failed and removed it from pending.",
        });
      } else {
        toast({
          title: "Still Pending on MTN MoMo",
          description: res?.reason || "If the payer received a MoMo debit SMS, use Confirm as Paid.",
        });
      }
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Verification Failed",
        description: err?.response?.data?.message || "Could not check MTN MoMo status right now.",
      });
    }
  };

  const handleConfirmPendingPayment = async (referenceId: string) => {
    try {
      const res = await companyApi.confirmAdminPayment(referenceId);
      invalidatePaymentViews();
      toast({
        variant: "success",
        title: "Marked as Paid",
        description: res?.message || "Transaction confirmed as paid and driver card(s) unlocked.",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Confirmation Failed",
        description: err?.response?.data?.message || "Could not confirm payment.",
      });
    }
  };

  const [selectedInvoice, setSelectedInvoice] = useState<{
    invoiceNo: string;
    transactionRef: string;
    item: string;
    amount: string;
    paymentChannel: string;
    date: string;
    status: string;
    clientName: string;
    clientType: "Company" | "Employer";
  } | null>(null);

  const downloadInvoicePDFDirect = async (
    invoiceData: typeof selectedInvoice,
    docType: "Invoice" | "Receipt" = "Invoice"
  ) => {
    if (!invoiceData) return;

    const titleText = docType === "Invoice" ? "Invoice" : "Payment Receipt";
    const fileName = `${docType}-${invoiceData.invoiceNo}.pdf`;

    let input = document.getElementById("invoice-pdf-container");
    let temporaryContainerCreated = false;

    if (!input) {
      temporaryContainerCreated = true;
      input = document.createElement("div");
      input.style.position = "fixed";
      input.style.left = "-9999px";
      input.style.top = "-9999px";
      input.style.width = "750px";
      input.style.backgroundColor = "#ffffff";
      document.body.appendChild(input);

      input.innerHTML = `
        <div style="padding: 40px; font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #0f172a;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start;">
            <div>
              <h1 style="font-size: 28px; font-weight: 700; margin: 0; color: #0f172a;">${titleText}</h1>
              <div style="margin-top: 16px; font-size: 12px; line-height: 1.6;">
                <div><strong style="width: 110px; display: inline-block;">${docType} number:</strong> <strong>${invoiceData.invoiceNo}</strong></div>
                <div><span style="width: 110px; display: inline-block; color: #475569;">Date of issue:</span> ${invoiceData.date}</div>
                <div><span style="width: 110px; display: inline-block; color: #475569;">Date due:</span> ${invoiceData.date}</div>
              </div>
            </div>
            <div style="text-align: right;">
              <img src="${logo}" style="height: 40px; width: auto; display: block; margin-left: auto;" />
              <span style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-top: 4px;">Ekaze</span>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 32px; font-size: 12px; line-height: 1.6;">
            <div>
              <p style="font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">Ekaze Ltd</p>
              <p style="margin: 0;">KN 5 Rd, Nyarugenge</p>
              <p style="margin: 0;">PMB 90375</p>
              <p style="margin: 0;">Kigali, Rwanda</p>
              <p style="margin: 0;">TIN: 129845763</p>
              <p style="margin: 0; color: #475569;">support@ekazepay.rw</p>
            </div>
            <div>
              <p style="font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">Bill to</p>
              <p style="font-weight: 600; margin: 0; color: #0f172a;">${invoiceData.clientName}'s Organization</p>
              <p style="margin: 0;">KK 11 St</p>
              <p style="margin: 0;">Kigali</p>
              <p style="margin: 0;">Rwanda</p>
              <p style="margin: 0; color: #475569;">${invoiceData.clientName.toLowerCase().replace(/\s+/g, '')}@gmail.com</p>
            </div>
          </div>

          <div style="margin-top: 32px;">
            <h2 style="font-size: 20px; font-weight: 700; margin: 0 0 4px 0; color: #0f172a;">${invoiceData.amount} paid on ${invoiceData.date}</h2>
            <p style="font-size: 12px; color: #2563eb; text-decoration: underline; margin: 0;">Paid online via ${invoiceData.paymentChannel}</p>
            <p style="font-size: 11px; color: #475569; margin-top: 12px;">While we prefer electronic payment methods, any checks must be sent to the address below, NOT to our Kigali main office.</p>
            <p style="font-family: monospace; color: #cbd5e1; margin: 4px 0;">---------------------------------</p>
            <p style="font-size: 10px; font-weight: 700; text-transform: uppercase; color: #334155; margin: 0;">PAYMENT ADDRESS:</p>
            <p style="font-size: 12px; font-weight: 600; margin: 2px 0 0 0;">Ekaze Ltd</p>
            <p style="font-size: 12px; margin: 0;">P.O. Box 104477</p>
            <p style="font-size: 12px; margin: 0;">Kigali, Rwanda</p>
          </div>

          <div style="margin-top: 32px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
              <thead>
                <tr style="border-bottom: 2px solid #0f172a; text-align: left; color: #475569; font-weight: 600;">
                  <th style="padding-bottom: 8px;">Description</th>
                  <th style="padding-bottom: 8px; text-align: right;">Qty</th>
                  <th style="padding-bottom: 8px; text-align: right;">Unit price</th>
                  <th style="padding-bottom: 8px; text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr style="border-bottom: 1px solid #e2e8f0;">
                  <td style="padding: 12px 0;">
                    <div style="font-weight: 600; color: #0f172a;">${invoiceData.item}</div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">Service Period: ${invoiceData.date}</div>
                  </td>
                  <td style="padding: 12px 0; text-align: right; font-weight: 500;">1</td>
                  <td style="padding: 12px 0; text-align: right; font-weight: 500;">${invoiceData.amount}</td>
                  <td style="padding: 12px 0; text-align: right; font-weight: 700; color: #0f172a;">${invoiceData.amount}</td>
                </tr>
              </tbody>
            </table>

            <div style="display: flex; justify-content: flex-end; margin-top: 16px;">
              <div style="width: 240px; font-size: 12px;">
                <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #334155;">
                  <span>Subtotal</span>
                  <span style="font-weight: 500;">${invoiceData.amount}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; color: #334155;">
                  <span>Total</span>
                  <span style="font-weight: 500;">${invoiceData.amount}</span>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 8px 0; font-weight: 700; color: #0f172a; font-size: 14px;">
                  <span>Amount paid</span>
                  <span>${invoiceData.amount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    try {
      const canvas = await html2canvas(input, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const imgWidth = 210;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(fileName);
    } catch (err) {
      console.error("PDF download error:", err);
      window.print();
    } finally {
      if (temporaryContainerCreated && input && input.parentNode) {
        input.parentNode.removeChild(input);
      }
    }
  };

  // Selected Item Detail Modal State
  const [modalItem, setModalItem] = useState<{ title: string; type: "worker" | "employer" | "company"; details: any } | null>(null);
  const [selectedAuditUserId, setSelectedAuditUserId] = useState<number | null>(null);

  const [tabSearchQuery, setTabSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  const handleFilterSelect = (catId: string, val: string) => {
    if (val === "all" || !val) {
      handleRemoveFilter(catId);
    } else {
      setActiveFilters((prev) => ({ ...prev, [catId]: val }));
    }
  };

  const handleRemoveFilter = (catId: string) => {
    setActiveFilters((prev) => {
      const next = { ...prev };
      delete next[catId];
      return next;
    });
  };

  const handleClearAllFilters = () => {
    setActiveFilters({});
    setTabSearchQuery("");
  };

  // Categories for StudioFilterBar
  const companyWorkerCategories: FilterCategory[] = [
    {
      id: "card_paid",
      label: "Card Generated",
      options: [
        { value: "all", label: "All" },
        { value: "yes", label: "Yes" },
        { value: "no", label: "No" },
      ],
    },
    {
      id: "status",
      label: "Status",
      options: [
        { value: "all", label: "All Status" },
        { value: "active", label: "Active" },
        { value: "pending", label: "Pending" },
        { value: "suspended", label: "Suspended" },
        { value: "inactive", label: "Inactive" },
      ],
    },
    {
      id: "verified",
      label: "Verified",
      options: [
        { value: "all", label: "All" },
        { value: "verified", label: "Verified" },
        { value: "unverified", label: "Unverified" },
      ],
    },
  ];

  const employerWorkerCategories: FilterCategory[] = [
    {
      id: "status",
      label: "Status",
      options: [
        { value: "all", label: "All Status" },
        { value: "active", label: "Active" },
        { value: "pending", label: "Pending" },
      ],
    },
  ];

  const subscriptionCategories: FilterCategory[] = [
    {
      id: "status",
      label: "Status",
      options: [
        { value: "all", label: "All Status" },
        { value: "Paid & Verified", label: "Paid & Verified" },
        { value: "Pending", label: "Pending" },
      ],
    },
    {
      id: "paidByRole",
      label: "Paid By",
      options: [
        { value: "all", label: "All Payers" },
        { value: "company", label: "Company" },
        { value: "admin", label: "System Admin" },
      ],
    },
    {
      id: "channel",
      label: "Payment Channel",
      options: [
        { value: "all", label: "All Channels" },
        { value: "MTN Mobile Money", label: "MTN Mobile Money" },
        { value: "Ecobank MoMo", label: "Ecobank MoMo" },
        { value: "Airtel Money", label: "Airtel Money" },
      ],
    },
  ];

  const employerCompanyCategories: FilterCategory[] = [
    {
      id: "status",
      label: "Partnership Status",
      options: [
        { value: "all", label: "All Status" },
        { value: "active", label: "Active Partnership" },
        { value: "pending", label: "Pending" },
      ],
    },
  ];

  // Fetch company data & employers
  const { data: companiesData, isLoading: isLoadingCompanies } = useCompanies(1);
  const { data: employersData, isLoading: isLoadingEmployers } = useUsers(1, { role: "employer" });
  const { data: companyFullData, isLoading: isLoadingCompanyDetails } = useCompanyFullDetails(selectedCompanyId);
  const { data: employerFullData, isLoading: isLoadingEmployerDetails } = useEmployerFullDetails(selectedEmployerId);

  const companies: Company[] = Array.isArray(companiesData?.data)
    ? (companiesData.data as any)
    : (Array.isArray(companiesData?.data?.data)
      ? (companiesData.data.data as any)
      : (Array.isArray(companiesData) ? (companiesData as any) : []));
  const employersList = Array.isArray(employersData?.data)
    ? employersData.data
    : (Array.isArray(employersData?.data?.data) ? employersData.data.data : []);

  const handleOpenCompany = (company: Company) => {
    setSelectedCompanyId(company.id);
    setSelectedCompanyName(company.business_name || company.company_name || "Company");
    setSelectedCompanyWorkersCount(company.total_workers ?? 0);
    setCompanyActiveTab("workers");
    setSelectedWorkerIds([]);
    setCurrentPath("company-detail");
    handleClearAllFilters();
  };

  const handleOpenEmployer = (emp: any) => {
    setSelectedEmployerId(emp.id);
    setSelectedEmployerName(emp.name || "Employer");
    setCurrentPath("employer-detail");
    handleClearAllFilters();
  };

  const formatTxnRow = (txn: any, clientName: string, clientType: "Company" | "Employer") => {
    let feeType = "Platform Service Fee";
    if (txn.type === "company_fee") {
      feeType = "Company Platform License Fee";
    } else if (txn.type === "hiring_fee") {
      feeType = "Worker Placement & Contact Unlock Fee";
    } else if (txn.type === "contact_unlock") {
      feeType = "Direct Contact Access Fee";
    } else if (txn.type === "salary_payment") {
      feeType = "Worker Monthly Salary Disbursement";
    } else if (txn.type === "card_payment") {
      feeType = "Platform ID Card Verification Fee";
    } else if (txn.metadata?.purpose) {
      feeType = txn.metadata.purpose;
    }

    let channel = "N/A";
    const method = (txn.payment_method || "").toLowerCase();
    if (method.includes("ecobank")) {
      channel = "Ecobank MoMo";
    } else if (method.includes("mtn")) {
      channel = "MTN Mobile Money";
    } else if (method.includes("airtel")) {
      channel = "Airtel Money";
    } else if (method) {
      channel = txn.payment_method;
    }

    const formattedDate = txn.created_at
      ? new Date(txn.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      })
      : "N/A";

    const rawStatus = String(txn.status || "").toLowerCase();
    const displayStatus = rawStatus === "successful" ? "Paid & Verified" : (txn.status || "Pending");

    const paidForNames: string[] = Array.isArray(txn.paid_for_names)
      ? txn.paid_for_names
      : [];
    const paidForLabel: string =
      txn.paid_for_label ||
      (paidForNames.length > 0 ? paidForNames.join(", ") : clientName);
    const paidByName: string = txn.paid_by_name || clientName;
    const paidByRole: string = txn.paid_by_role || "";
    const paidByPhone: string = txn.paid_by_phone || txn.phone_number || "";

    return {
      invoiceNo: txn.reference_id || `REF-${txn.id}`,
      transactionRef: txn.reference_id || `TXN-${txn.id}`,
      item: feeType,
      paidByName,
      paidByRole,
      paidByPhone,
      paidForNames,
      paidForLabel,
      amount: `${Number(txn.amount || 0).toLocaleString()} RWF`,
      paymentChannel: channel,
      date: formattedDate,
      status: displayStatus,
      rawStatus,
      clientName: clientName,
      clientType: clientType,
      rawAmount: Number(txn.amount || 0),
    };
  };

  const companyTxnRows = Array.isArray(companyFullData?.data?.transactions)
    ? companyFullData.data.transactions
        .map((txn: any) => formatTxnRow(txn, selectedCompanyName || "Company", "Company"))
        .filter((row: any) => row.rawStatus !== "failed")
    : [];

  const summarizePaidRows = (rows: any[]) => {
    const successfulRows = rows.filter((r) => r.rawStatus === "successful");
    const peopleCount = successfulRows.reduce(
      (sum, r) => sum + (Array.isArray(r.paidForNames) && r.paidForNames.length > 0 ? r.paidForNames.length : 1),
      0
    );
    const totalAmount = successfulRows.reduce((sum, r) => sum + (Number(r.rawAmount) || 0), 0);
    return {
      peopleCount,
      totalAmount,
      paymentCount: successfulRows.length,
    };
  };

  const companySubSummary = summarizePaidRows(companyTxnRows);

  const employerTxnRows = Array.isArray(employerFullData?.data?.transactions)
    ? employerFullData.data.transactions.map((txn: any) =>
      formatTxnRow(txn, selectedEmployerName || "Employer", "Employer")
    )
    : [];

  return (
    <div className="w-full bg-white space-y-0">
      {/* Top Header - Google Drive Breadcrumb Style */}
      <div className="pt-1 pb-2 px-0">
        <PageHeaderBreadcrumb
          title={
            currentPath === "root" || currentPath === "companies"
              ? "Companies"
              : currentPath === "employers"
                ? "Employers"
                : currentPath === "company-detail"
                  ? selectedCompanyName || "Company Details"
                  : selectedEmployerName || "Employer Details"
          }
          items={
            currentPath === "root"
              ? []
              : currentPath === "companies"
                ? []
                : currentPath === "company-detail"
                  ? [
                    {
                      label: "Companies",
                      onClick: () => {
                        setCurrentPath("root");
                        setSelectedCompanyId(null);
                        setSelectedEmployerId(null);
                        setTabSearchQuery("");
                      },
                    },
                  ]
                  : [
                    {
                      label: "Companies",
                      onClick: () => {
                        setCurrentPath("root");
                        setSelectedCompanyId(null);
                        setSelectedEmployerId(null);
                        setTabSearchQuery("");
                      },
                    },
                  ]
          }
        >
          <div className="flex items-center border border-slate-200 rounded p-0.5 bg-white">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded transition-colors ${viewMode === "grid" ? "bg-blue-50 text-[#2478b8]" : "text-slate-500 hover:text-slate-800"
                }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded transition-colors ${viewMode === "list" ? "bg-blue-50 text-[#2478b8]" : "text-slate-500 hover:text-slate-800"
                }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </PageHeaderBreadcrumb>
      </div>

      {/* Main Content Layout Container */}
      <div className="w-full bg-white border-t border-slate-200 space-y-4">
        {/* ========================================================================= */}
        {/* LEVEL 0: ROOT VIEW - FOLDERS (Companies) */}
        {/* ========================================================================= */}
        {currentPath === "root" && (
          <div className="pt-2">
            {viewMode === "grid" ? (
              <div className="flex flex-wrap items-start gap-8 pt-2">
                {/* Folder 1: Companies */}
                <div
                  onClick={() => setCurrentPath("companies")}
                  className="group flex flex-col items-center justify-center p-2 cursor-pointer text-center select-none w-32 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  <div className="mb-2">
                    <BlueFolderIcon className="w-14 h-11" />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8] transition-colors line-clamp-2">
                    Companies
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                    {isLoadingCompanies ? "..." : `${companies.length} items`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                <div
                  onClick={() => setCurrentPath("companies")}
                  className="group flex items-center justify-between py-2.5 px-2 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <BlueFolderIcon className="w-6 h-5" />
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8]">
                      Companies
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-normal">
                    {isLoadingCompanies ? "..." : `${companies.length} items`}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* LEVEL 1: COMPANIES FOLDER - UNIFORM FOLDERS */}
        {/* ========================================================================= */}
        {currentPath === "companies" && (
          <div className="pt-2">
            {isLoadingCompanies ? (
              <div className="flex flex-wrap gap-8 pt-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-24 w-32 rounded-lg" />
                ))}
              </div>
            ) : companies.length === 0 ? (
              <CharacterIllustration
                type="companies"
                title="No Companies Found"
                description="There are no registered companies in the database."
              />
            ) : viewMode === "grid" ? (
              <div className="flex flex-wrap items-start gap-8 pt-2">
                {companies.map((company) => (
                  <div
                    key={company.id}
                    onClick={() => handleOpenCompany(company)}
                    className="group flex flex-col items-center justify-center p-2 cursor-pointer text-center select-none w-32 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <div className="mb-2">
                      <BlueFolderIcon className="w-14 h-11" />
                    </div>
                    <h3 className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8] transition-colors line-clamp-2">
                      {company.business_name || company.company_name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                      {`${company.total_workers ?? 0} ${company.total_workers === 1 ? 'item' : 'items'}`}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {companies.map((company) => (
                  <div
                    key={company.id}
                    onClick={() => handleOpenCompany(company)}
                    className="group flex items-center justify-between py-2.5 px-2 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <BlueFolderIcon className="w-6 h-5" />
                      <div>
                        <span className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8] block">
                          {company.business_name || company.company_name}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 font-normal">
                      {`${company.total_workers ?? 0} ${company.total_workers === 1 ? 'item' : 'items'}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* LEVEL 1: EMPLOYERS FOLDER - UNIFORM FOLDERS */}
        {/* ========================================================================= */}
        {currentPath === "employers" && (
          <div className="pt-2">
            {isLoadingEmployers ? (
              <div className="flex flex-wrap gap-8 pt-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-24 w-32 rounded-lg" />
                ))}
              </div>
            ) : employersList.length === 0 ? (
              <CharacterIllustration
                type="users"
                title="No Employers Found"
                description="No registered employers found in the database."
              />
            ) : viewMode === "grid" ? (
              <div className="flex flex-wrap items-start gap-8 pt-2">
                {employersList.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => handleOpenEmployer(emp)}
                    className="group flex flex-col items-center justify-center p-2 cursor-pointer text-center select-none w-32 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    <div className="mb-2">
                      <BlueFolderIcon className="w-14 h-11" />
                    </div>
                    <h3 className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8] transition-colors line-clamp-2">
                      {emp.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-normal">
                      Employer
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {employersList.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => handleOpenEmployer(emp)}
                    className="group flex items-center justify-between py-2.5 px-2 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <BlueFolderIcon className="w-6 h-5" />
                      <div>
                        <span className="text-xs font-semibold text-slate-800 group-hover:text-[#2478b8] block">
                          {emp.name}
                        </span>
                        <span className="text-[11px] text-slate-400">{emp.email}</span>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 font-normal">
                      Employer
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* LEVEL 2: SPECIFIC COMPANY DETAIL VIEW - TABLE TABS */}
        {/* ========================================================================= */}
        {currentPath === "company-detail" && (() => {
          const allCompanyWorkers: any[] = Array.isArray(companyFullData?.data?.workers)
            ? companyFullData.data.workers
            : [];
          const filteredWorkers = allCompanyWorkers.filter((w: any) => {
            const name = w.user?.name || "";
            const email = w.user?.email || "";
            const phone = w.user?.phone || "";
            const matchesSearch =
              !tabSearchQuery ||
              name.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
              email.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
              phone.toLowerCase().includes(tabSearchQuery.toLowerCase());
            const workerStatus = (w.user?.status || "active").toLowerCase();
            const matchesStatus =
              !activeFilters.status ||
              activeFilters.status === "all" ||
              workerStatus === activeFilters.status.toLowerCase();
            const workerPaid = isDriverCardPaid(w);
            const matchesCardPaid =
              !activeFilters.card_paid ||
              activeFilters.card_paid === "all" ||
              (activeFilters.card_paid === "yes" ? workerPaid : !workerPaid);
            const isVerified = Boolean(w.user?.is_verified);
            const matchesVerified =
              !activeFilters.verified ||
              activeFilters.verified === "all" ||
              (activeFilters.verified === "verified" ? isVerified : !isVerified);
            return matchesSearch && matchesStatus && matchesCardPaid && matchesVerified;
          });
          const selectedWorkers = filteredWorkers.filter((w: any) => selectedWorkerIds.includes(Number(w.id)));
          const allSelectedPaid = selectedWorkers.length > 0 && selectedWorkers.every(isDriverCardPaid);

          return (
          <div className="w-full bg-white space-y-0">
            <TableTabs
              activeTab={companyActiveTab}
              onChange={(v) => {
                setCompanyActiveTab(v);
                setSelectedWorkerIds([]);
                setTabSearchQuery("");
                setActiveFilters({});
              }}
              tabs={[
                {
                  key: "workers",
                  label: "Workers",
                  count: companyFullData?.data?.workers?.length ?? selectedCompanyWorkersCount,
                },
                {
                  key: "subscriptions",
                  label: "Subscriptions & Fees",
                  count:
                    companySubSummary.peopleCount > 0 || companySubSummary.totalAmount > 0
                      ? `${companySubSummary.peopleCount} • ${companySubSummary.totalAmount.toLocaleString()} RWF`
                      : 0,
                },
              ]}
            />

            {/* Contextual Bulk Action Bar or StudioFilterBar */}
            {companyActiveTab === "workers" && selectedWorkerIds.length > 0 ? (
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setSelectedWorkerIds([])}
                    className="p-1 hover:bg-slate-200 rounded-full text-slate-500 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold text-slate-700 font-sans">
                    {selectedWorkerIds.length} selected
                  </span>
                </div>

                <Button
                  size="sm"
                  onClick={
                    allSelectedPaid
                      ? () => openPrintCards(selectedWorkerIds)
                      : () => requestCards(selectedWorkerIds, true)
                  }
                  disabled={isGeneratingCards}
                  className="h-7 text-xs bg-[#2478b8] hover:bg-[#1b6296] text-white rounded font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  {isGeneratingCards ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {allSelectedPaid ? "Get Business Cards" : "Generate Business Cards"} ({selectedWorkerIds.length})
                  </span>
                </Button>
              </div>
            ) : (
              <StudioFilterBar
                categories={
                  companyActiveTab === "workers"
                    ? companyWorkerCategories
                    : subscriptionCategories
                }
                activeFilters={activeFilters}
                onFilterSelect={handleFilterSelect}
                onRemoveFilter={handleRemoveFilter}
                searchTerm={tabSearchQuery}
                searchPlaceholder={
                  companyActiveTab === "workers"
                    ? "Search in Workers..."
                    : "Search in Subscriptions & Fees..."
                }
                onSearchChange={(val) => setTabSearchQuery(val)}
                onClearAll={handleClearAllFilters}
              />
            )}

            {/* TAB 1: WORKERS TAB (Matched with User Management Drivers Table) */}
            <div className={companyActiveTab === "workers" ? "block mt-2" : "hidden"}>
              {isLoadingCompanyDetails ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-8 w-full" />
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : filteredWorkers.length === 0 ? (
                <CharacterIllustration
                  type="workers"
                  title="No Workers Associated"
                  description="No registered workers under this company."
                />
              ) : (
                <div className="overflow-x-auto w-full">
                  <Table className="w-full min-w-[750px] border-collapse">
                    <TableHeader className="bg-transparent border-b border-slate-200">
                      <TableRow className="hover:bg-transparent border-b border-slate-200">
                        <TableHead className="w-10 pl-2">
                          <Checkbox
                            checked={filteredWorkers.length > 0 && filteredWorkers.every((w: any) => selectedWorkerIds.includes(Number(w.id)))}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedWorkerIds(filteredWorkers.map((w: any) => Number(w.id)));
                              } else {
                                setSelectedWorkerIds([]);
                              }
                            }}
                            className="border-slate-400 rounded-[3px]"
                          />
                        </TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Driver</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Email</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Contact</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Company</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Card Generated</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Status</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Verified</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans">Location</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans text-right pr-2">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredWorkers.map((w: any) => {
                        const workerId = Number(w.id);
                        const isSelected = selectedWorkerIds.includes(workerId);
                        const isPaid = isDriverCardPaid(w);
                        return (
                          <TableRow
                            key={workerId}
                            className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${isSelected ? "bg-blue-50/50" : ""}`}
                          >
                            <TableCell className="pl-2">
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() =>
                                  setSelectedWorkerIds((prev) =>
                                    prev.includes(workerId)
                                      ? prev.filter((item) => item !== workerId)
                                      : [...prev, workerId]
                                  )
                                }
                                className="border-slate-400 rounded-[3px]"
                              />
                            </TableCell>
                            <TableCell className="py-3">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8 border border-slate-200">
                                  <AvatarImage src={w.user?.profile_photo || undefined} />
                                  <AvatarFallback className="p-0 bg-transparent border-none">
                                    <DefaultAvatarSVG className="w-full h-full" />
                                  </AvatarFallback>
                                </Avatar>
                                <p className="text-xs font-semibold text-slate-900 font-sans">
                                  {w.user?.name || "Driver"}
                                </p>
                              </div>
                            </TableCell>
                            <TableCell className="py-3">
                              <p className="text-xs font-normal text-slate-700 font-sans">{w.user?.email || "—"}</p>
                            </TableCell>
                            <TableCell className="py-3">
                              <p className="text-xs font-normal text-slate-700 font-sans">{w.user?.phone || "—"}</p>
                            </TableCell>
                            <TableCell className="py-3">
                              <span className="text-xs font-normal text-slate-700 font-sans">
                                {selectedCompanyName || companyFullData?.data?.company?.company_name || "—"}
                              </span>
                            </TableCell>
                            <TableCell className="py-3 whitespace-nowrap">
                              {isPaid ? (
                                <div className="text-xs font-sans">
                                  <div className="font-medium text-slate-800">Yes</div>
                                  <div className="text-[11px] text-slate-500">
                                    Valid: {formatCardValidityRange(w.card_paid_at, w.updated_at || w.created_at)}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs font-normal text-slate-700 font-sans">No</span>
                              )}
                            </TableCell>
                            <TableCell className="py-3">
                              <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize">
                                {w.user?.status || "active"}
                              </span>
                            </TableCell>
                            <TableCell className="py-3">
                              {w.user?.is_verified ? (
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
                            <TableCell className="text-xs text-slate-900 font-semibold font-sans py-3">
                              {w.user?.district || "N/A"}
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
                                  {
                                    label: isPaid ? "Get Card" : "Generate Card",
                                    onClick: () => {
                                      if (isPaid) {
                                        openPrintCards([workerId]);
                                      } else {
                                        requestCards([workerId], false);
                                      }
                                    },
                                  },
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
            </div>

            {/* TAB 2: SUBSCRIPTIONS TAB */}
            <div className={companyActiveTab === "subscriptions" ? "block mt-2" : "hidden"}>
              {isLoadingCompanyDetails ? (
                <div className="p-6 space-y-3">
                  <Skeleton className="h-8 w-full" />
                  {[...Array(3)].map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : (() => {
                const filteredRows = companyTxnRows.filter((row: any) => {
                  const matchesSearch =
                    !tabSearchQuery ||
                    row.invoiceNo.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                    row.item.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                    (row.paidByName || "").toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                    (row.paidForLabel || "").toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                    row.paymentChannel.toLowerCase().includes(tabSearchQuery.toLowerCase());
                  const matchesStatus =
                    !activeFilters.status ||
                    activeFilters.status === "all" ||
                    row.status.toLowerCase() === activeFilters.status.toLowerCase();
                  const matchesPaidByRole =
                    !activeFilters.paidByRole ||
                    activeFilters.paidByRole === "all" ||
                    (row.paidByRole || "").toLowerCase() === activeFilters.paidByRole.toLowerCase();
                  const matchesChannel =
                    !activeFilters.channel ||
                    activeFilters.channel === "all" ||
                    (row.paymentChannel || "").toLowerCase() === activeFilters.channel.toLowerCase();
                  return matchesSearch && matchesStatus && matchesPaidByRole && matchesChannel;
                });

                if (filteredRows.length === 0) {
                  return (
                    <CharacterIllustration
                      type="transactions"
                      title="No Subscriptions or Fees Yet"
                      description="No payment transactions or fee records found in the database for this company."
                    />
                  );
                }

                const filteredSummary = summarizePaidRows(filteredRows);

                return (
                  <div className="overflow-x-auto w-full">
                    <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 px-1 border-b border-slate-200 bg-slate-50/70 text-xs font-sans">
                      <div className="flex items-center gap-2 text-slate-600">
                        <span>Paid Count:</span>
                        <span className="font-bold text-slate-900">
                          {filteredSummary.peopleCount} {filteredSummary.peopleCount === 1 ? "person" : "people"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <span>Total Paid:</span>
                        <span className="font-bold text-slate-900">
                          {filteredSummary.totalAmount.toLocaleString()} RWF
                        </span>
                      </div>
                    </div>
                    <Table className="w-full min-w-[920px] border-collapse">
                      <TableHeader className="bg-transparent border-b border-slate-200">
                        <TableRow className="hover:bg-transparent border-b border-slate-200">
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Invoice / Ref</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Fee Type / Item</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Paid By</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Paid For</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Amount (RWF)</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Payment Channel</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Payment Date</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Status</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3 text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRows.map((row: any, idx: number) => {
                          const roleLabel =
                            row.paidByRole === "admin"
                              ? "System Admin"
                              : row.paidByRole === "company"
                                ? "Company"
                                : row.paidByRole || "";
                          const paidSubline = [roleLabel, row.paidByPhone].filter(Boolean).join(" • ");
                          const paidForList: string[] = Array.isArray(row.paidForNames) && row.paidForNames.length > 0
                            ? row.paidForNames
                            : [row.paidForLabel || selectedCompanyName || "—"];

                          return (
                            <TableRow key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                              <TableCell className="py-3 text-xs font-mono font-semibold text-slate-800">
                                {row.invoiceNo}
                              </TableCell>
                              <TableCell className="py-3 text-xs font-semibold text-slate-900">
                                {row.item}
                              </TableCell>
                              <TableCell className="py-3 text-xs font-sans">
                                <div className="font-semibold text-slate-900">{row.paidByName}</div>
                                {paidSubline && (
                                  <div className="text-[11px] text-slate-500 capitalize">{paidSubline}</div>
                                )}
                              </TableCell>
                              <TableCell className="py-3 text-xs font-sans max-w-[220px]">
                                <div className="font-medium text-slate-800 truncate" title={paidForList.join(", ")}>
                                  {paidForList.length <= 2
                                    ? paidForList.join(", ")
                                    : `${paidForList[0]}, ${paidForList[1]} +${paidForList.length - 2} more`}
                                </div>
                                {paidForList.length > 1 && (
                                  <div className="text-[11px] text-slate-500">{paidForList.length} drivers</div>
                                )}
                              </TableCell>
                              <TableCell className="py-3 text-xs font-bold text-slate-900 whitespace-nowrap">
                                {row.amount}
                              </TableCell>
                              <TableCell className="py-3 text-xs text-slate-600 font-normal">{row.paymentChannel}</TableCell>
                              <TableCell className="py-3 text-xs text-slate-600 font-normal whitespace-nowrap">{row.date}</TableCell>
                              <TableCell className="py-3 text-xs">
                                <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize whitespace-nowrap">
                                  {row.status}
                                </span>
                              </TableCell>
                              <TableCell className="py-3 pr-2 text-right">
                                <CustomDropdown
                                  widthClass="w-48"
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
                                    ...(row.rawStatus === "pending"
                                      ? [
                                          {
                                            label: "Verify MoMo Status",
                                            onClick: () => handleVerifyPendingPayment(row.transactionRef),
                                          },
                                          {
                                            label: "Confirm as Paid",
                                            onClick: () => handleConfirmPendingPayment(row.transactionRef),
                                          },
                                          "separator" as const,
                                        ]
                                      : []),
                                    {
                                      label: "Download Invoice",
                                      onClick: () => downloadInvoicePDFDirect(row, "Invoice"),
                                    },
                                    {
                                      label: "Download Receipt",
                                      onClick: () => downloadInvoicePDFDirect(row, "Receipt"),
                                    },
                                  ]}
                                />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                );
              })()}
            </div>
          </div>
        );
        })()}

        {/* ========================================================================= */}
        {/* LEVEL 2: SPECIFIC EMPLOYER DETAIL VIEW - INCIDENT MANAGEMENT STYLE TABS */}
        {/* ========================================================================= */}
        {currentPath === "employer-detail" && (
          <div className="space-y-4">
            <Tabs value={employerActiveTab} onValueChange={(v) => { setEmployerActiveTab(v as any); setTabSearchQuery(""); }} className="w-full space-y-4">
              <TabsList className={tableTabListClass}>
                <TabsTrigger value="hired-workers" className={tableTabTriggerClass}>
                  <span>Hired Workers</span>
                  <span className={tableTabBadgeClass}>{employerFullData?.data?.hired_workers?.length || 0}</span>
                </TabsTrigger>
                <TabsTrigger value="companies" className={tableTabTriggerClass}>
                  <span>Companies</span>
                  <span className={tableTabBadgeClass}>{employerFullData?.data?.companies?.length || 0}</span>
                </TabsTrigger>
                <TabsTrigger value="subscriptions" className={tableTabTriggerClass}>
                  <span>Subscriptions &amp; Fees</span>
                </TabsTrigger>
              </TabsList>

              {/* StudioFilterBar matching App-Wide Consistent Design */}
              <StudioFilterBar
                categories={
                  employerActiveTab === "hired-workers"
                    ? employerWorkerCategories
                    : employerActiveTab === "companies"
                      ? employerCompanyCategories
                      : subscriptionCategories
                }
                activeFilters={activeFilters}
                onFilterSelect={handleFilterSelect}
                onRemoveFilter={handleRemoveFilter}
                searchTerm={tabSearchQuery}
                searchPlaceholder={
                  employerActiveTab === "hired-workers"
                    ? "Search in Hired Workers..."
                    : employerActiveTab === "companies"
                      ? "Search in Companies..."
                      : "Search in Subscriptions & Fees..."
                }
                onSearchChange={(val) => setTabSearchQuery(val)}
                onClearAll={handleClearAllFilters}
              />

              {/* TAB 1: HIRED WORKERS TAB */}
              <TabsContent value="hired-workers" className="mt-2">
                {isLoadingEmployerDetails ? (
                  <div className="flex flex-col gap-2 pt-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-lg" />
                    ))}
                  </div>
                ) : !employerFullData?.data?.hired_workers || employerFullData.data.hired_workers.length === 0 ? (
                  <CharacterIllustration
                    type="workers"
                    title="No Hired Workers Yet"
                    description="This employer has not hired any workers yet."
                  />
                ) : (
                  <Table>
                    <TableHeader className="bg-transparent border-b border-slate-200">
                      <TableRow className="hover:bg-transparent border-b border-slate-200">
                        <TableHead className="text-xs font-semibold text-slate-700 py-3">Worker Name</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-700 py-3">Phone / Contact</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-700 py-3">Category / Skills</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-700 py-3">Supplying Company</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-700 py-3">Status</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-700 py-3 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employerFullData.data.hired_workers
                        .filter((w: any) => {
                          const matchesSearch =
                            !tabSearchQuery ||
                            (w.name || "").toLowerCase().includes(tabSearchQuery.toLowerCase());
                          const matchesStatus =
                            !activeFilters.status ||
                            activeFilters.status === "all" ||
                            (w.status || "").toLowerCase().includes(activeFilters.status.toLowerCase());
                          return matchesSearch && matchesStatus;
                        })
                        .map((w: any, index: number) => (
                          <TableRow key={index} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                            <TableCell className="py-3 text-xs font-semibold text-slate-900">{w.name}</TableCell>
                            <TableCell className="py-3 text-xs text-slate-600 font-normal">{w.phone || w.email || "N/A"}</TableCell>
                            <TableCell className="py-3 text-xs text-slate-600 font-normal">{w.job_title || w.category || w.role || "General Worker"}</TableCell>
                            <TableCell className="py-3 text-xs text-slate-700 font-medium">{w.company_name || "Direct Hire"}</TableCell>
                            <TableCell className="py-3 text-xs">
                              <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize">
                                {w.status || "Hired"}
                              </span>
                            </TableCell>
                            <TableCell className="py-3 pr-2 text-right">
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
                                  {
                                    label: "View Details",
                                    onClick: () =>
                                      setModalItem({
                                        title: w.name || "Hired Worker",
                                        type: "worker",
                                        details: w,
                                      }),
                                  },
                                  {
                                    label: "Logs",
                                    onClick: () => {
                                      const uId = w.worker?.user_id || w.worker_id || w.user_id || w.id;
                                      window.open(`/user-logs?user_id=${uId}`, "_blank");
                                    },
                                  },
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              {/* TAB 2: COMPANIES TAB */}
              <TabsContent value="companies" className="mt-2">
                {isLoadingEmployerDetails ? (
                  <div className="flex flex-col gap-2 pt-2">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full rounded-lg" />
                    ))}
                  </div>
                ) : !employerFullData?.data?.companies || employerFullData.data.companies.length === 0 ? (
                  <CharacterIllustration
                    type="companies"
                    title="No Associated Companies"
                    description="This employer has not partnered with any company yet."
                  />
                ) : (
                  <Table>
                    <TableHeader className="bg-transparent border-b border-slate-200">
                      <TableRow className="hover:bg-transparent border-b border-slate-200">
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Partner Company</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Contact Email</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Phone</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Workers Supplied</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Status</TableHead>
                        <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {employerFullData.data.companies
                        .filter((cmp: any) => {
                          const matchesSearch =
                            !tabSearchQuery ||
                            (cmp.name || "").toLowerCase().includes(tabSearchQuery.toLowerCase());
                          const matchesStatus =
                            !activeFilters.status ||
                            activeFilters.status === "all" ||
                            (cmp.status || "").toLowerCase().includes(activeFilters.status.toLowerCase());
                          return matchesSearch && matchesStatus;
                        })
                        .map((cmp: any, index: number) => (
                          <TableRow key={index} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                            <TableCell className="py-3 text-xs font-semibold text-slate-900 font-sans">{cmp.name}</TableCell>
                            <TableCell className="py-3 text-xs font-semibold text-slate-900 font-sans">{cmp.email || "N/A"}</TableCell>
                            <TableCell className="py-3 text-xs font-semibold text-slate-900 font-sans">{cmp.phone || "N/A"}</TableCell>
                            <TableCell className="py-3 text-xs font-semibold text-slate-900">{cmp.workers_supplied || 0} Workers</TableCell>
                            <TableCell className="py-3 text-xs">
                              <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize">
                                {cmp.status || "Active"}
                              </span>
                            </TableCell>
                            <TableCell className="py-3 pr-2 text-right">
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
                                  {
                                    label: "View Details",
                                    onClick: () =>
                                      setModalItem({
                                        title: cmp.name || "Partner Company",
                                        type: "company",
                                        details: cmp,
                                      }),
                                  },
                                  {
                                    label: "Logs",
                                    onClick: () => {
                                      const uId = cmp.user_id || cmp.id;
                                      window.open(`/user-logs?user_id=${uId}`, "_blank");
                                    },
                                  },
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              {/* TAB 3: SUBSCRIPTIONS & FEES TAB */}
              <TabsContent value="subscriptions" className="mt-2">
                {isLoadingEmployerDetails ? (
                  <div className="p-6 space-y-3">
                    <Skeleton className="h-8 w-full" />
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : (() => {
                  const filteredRows = employerTxnRows.filter((row: any) => {
                    const matchesSearch =
                      !tabSearchQuery ||
                      row.invoiceNo.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                      row.item.toLowerCase().includes(tabSearchQuery.toLowerCase()) ||
                      row.paymentChannel.toLowerCase().includes(tabSearchQuery.toLowerCase());
                    const matchesStatus =
                      !activeFilters.status ||
                      activeFilters.status === "all" ||
                      row.status.toLowerCase().includes(activeFilters.status.toLowerCase());
                    return matchesSearch && matchesStatus;
                  });

                  if (filteredRows.length === 0) {
                    return (
                      <CharacterIllustration
                        type="transactions"
                        title="No Subscriptions or Fees Yet"
                        description="No payment transactions or fee records found in the database for this employer."
                      />
                    );
                  }

                  return (
                    <Table>
                      <TableHeader className="bg-transparent border-b border-slate-200">
                        <TableRow className="hover:bg-transparent border-b border-slate-200">
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Invoice / Ref</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Fee Type / Description</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Amount (RWF)</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Payment Channel</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Payment Date</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">Status</TableHead>
                          <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3 text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredRows.map((row: any, idx: number) => (
                          <TableRow key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                            <TableCell className="py-3 text-xs font-mono font-semibold text-slate-800">
                              {row.invoiceNo}
                            </TableCell>
                            <TableCell className="py-3 text-xs font-semibold text-slate-900">
                              {row.item}
                            </TableCell>
                            <TableCell className="py-3 text-xs font-bold text-slate-900">
                              {row.amount}
                            </TableCell>
                            <TableCell className="py-3 text-xs text-slate-600 font-normal">{row.paymentChannel}</TableCell>
                            <TableCell className="py-3 text-xs text-slate-600 font-normal">{row.date}</TableCell>
                            <TableCell className="py-3 text-xs">
                              <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded capitalize">
                                {row.status}
                              </span>
                            </TableCell>
                            <TableCell className="py-3 pr-2 text-right">
                              <CustomDropdown
                                widthClass="w-48"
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
                                  {
                                    label: "Download Invoice",
                                    onClick: () => downloadInvoicePDFDirect(row, "Invoice"),
                                  },
                                  {
                                    label: "Download Receipt",
                                    onClick: () => downloadInvoicePDFDirect(row, "Receipt"),
                                  },
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  );
                })()}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>

      {/* Item Details Popup Modal */}
      <Dialog open={!!modalItem} onOpenChange={() => setModalItem(null)}>
        <DialogContent className="sm:max-w-md bg-white border border-slate-200 shadow-lg p-6">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <BlueFolderIcon className="w-8 h-7" />
              <DialogTitle className="text-base font-bold text-slate-900">
                {modalItem?.title}
              </DialogTitle>
            </div>
          </DialogHeader>

          {modalItem && (
            <div className="space-y-4 pt-3 text-xs text-slate-700">
              {modalItem.type === "worker" && (
                <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Name:</span>
                    <span className="font-semibold text-slate-900">{modalItem.details.user?.name || modalItem.details.name || "Worker"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> Email:</span>
                    <span className="font-medium text-slate-800">{modalItem.details.user?.email || modalItem.details.email || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> Phone:</span>
                    <span className="font-medium text-slate-800">{modalItem.details.user?.phone || modalItem.details.phone || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Job Title / Role:</span>
                    <span className="font-semibold text-blue-600">{modalItem.details.job_title || "Standard Worker"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Status:</span>
                    <Badge className="bg-green-100 text-green-800 border-green-200 text-[10px]">Active</Badge>
                  </div>
                </div>
              )}

              {modalItem.type === "employer" && (
                <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Employer Name:</span>
                    <span className="font-semibold text-slate-900">{modalItem.details.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> Email:</span>
                    <span className="font-medium text-slate-800">{modalItem.details.email}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> Phone:</span>
                    <span className="font-medium text-slate-800">{modalItem.details.phone || "N/A"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Requested Worker:</span>
                    <span className="font-medium text-slate-800">{modalItem.details.worker_requested || "General Worker"}</span>
                  </div>
                </div>
              )}

              {modalItem.type === "company" && (
                <div className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Company Name:</span>
                    <span className="font-semibold text-slate-900">{modalItem.details.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Workers Supplied:</span>
                    <span className="font-semibold text-blue-600">{modalItem.details.workers_supplied} Workers</span>
                  </div>
                </div>
              )}

              {(modalItem.details.user_id || modalItem.details.user?.id) && (
                <Button
                  size="sm"
                  className="w-full mt-2 bg-blue-600 hover:bg-blue-700 text-white text-xs flex items-center justify-center gap-2"
                  onClick={() => {
                    const uId = modalItem.details.user_id || modalItem.details.user?.id;
                    window.open(`/user-logs?user_id=${uId}`, "_blank");
                  }}
                >
                  <Activity className="w-3.5 h-3.5" />
                  View Activity &amp; Privacy Logs
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* User Details & Real-Time Privacy Activity Logs Modal */}
      <UserDetailsModal
        userId={selectedAuditUserId}
        isOpen={!!selectedAuditUserId}
        onClose={() => setSelectedAuditUserId(null)}
      />

      {/* Invoice & Payment Receipt Modal (Cloning User's Stripe/Anthropic Invoice Design) */}
      <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
        <DialogContent className="sm:max-w-2xl bg-white border border-slate-200 shadow-2xl p-0 overflow-hidden rounded-xl max-h-[90vh] overflow-y-auto">
          {selectedInvoice && (
            <div>
              {/* PDF Container capture area */}
              <div id="invoice-pdf-container" className="p-8 md:p-12 bg-white text-slate-900 font-sans">
                {/* Header: Title Left, Logo Right */}
                <div className="flex justify-between items-start">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-sans">Invoice</h1>
                    <div className="mt-4 space-y-1 text-xs text-slate-900 font-sans">
                      <div className="flex gap-4">
                        <span className="font-bold w-28 text-slate-900">Invoice number</span>
                        <span className="font-bold text-slate-900">{selectedInvoice.invoiceNo}</span>
                      </div>
                      <div className="flex gap-4">
                        <span className="font-medium w-28 text-slate-700">Date of issue</span>
                        <span className="text-slate-900">{selectedInvoice.date}</span>
                      </div>
                      <div className="flex gap-4">
                        <span className="font-medium w-28 text-slate-700">Date due</span>
                        <span className="text-slate-900">{selectedInvoice.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Ekaze Logo */}
                  <div className="flex flex-col items-end">
                    <img src={logo} alt="Ekaze Logo" className="h-10 w-auto object-contain mb-1" />
                    <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Ekaze</span>
                  </div>
                </div>

                {/* Addresses Grid (2 columns) */}
                <div className="grid grid-cols-2 gap-8 mt-10 text-xs text-slate-900 leading-relaxed">
                  {/* Left: Issuer Address */}
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-900">Ekaze Ltd</p>
                    <p>KN 5 Rd, Nyarugenge</p>
                    <p>PMB 90375</p>
                    <p>Kigali, Rwanda</p>
                    <p>TIN: 129845763</p>
                    <p className="text-slate-700">support@ekazepay.rw</p>
                  </div>

                  {/* Right: Bill to */}
                  <div className="space-y-0.5">
                    <p className="font-bold text-slate-900">Bill to</p>
                    <p className="text-slate-900 font-medium">{selectedInvoice.clientName}'s Organization</p>
                    <p>KK 11 St</p>
                    <p>Kigali</p>
                    <p>Rwanda</p>
                    <p className="text-slate-700">{selectedInvoice.clientName.toLowerCase().replace(/\s+/g, '')}@gmail.com</p>
                  </div>
                </div>

                {/* Amount Paid Highlight Header */}
                <div className="mt-10 space-y-2">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {selectedInvoice.amount} paid on {selectedInvoice.date}
                  </h2>
                  <a href="#" onClick={(e) => e.preventDefault()} className="text-xs text-blue-600 underline font-medium block">
                    Paid online via {selectedInvoice.paymentChannel}
                  </a>
                </div>

                {/* Payment Address & Info Notes */}
                <div className="mt-6 text-xs text-slate-700 space-y-1">
                  <p>While we prefer electronic payment methods,</p>
                  <p>any checks must be sent to the address below, NOT to our Kigali main office.</p>
                  <p className="text-slate-300 font-mono tracking-widest my-1">---------------------------------</p>
                  <p className="font-bold uppercase text-[10px] tracking-wider text-slate-800">PAYMENT ADDRESS:</p>
                  <p className="font-semibold text-slate-900">Ekaze Ltd</p>
                  <p>P.O. Box 104477</p>
                  <p>Kigali, Rwanda</p>
                </div>

                {/* Itemized Table */}
                <div className="mt-10">
                  <div className="grid grid-cols-12 text-xs font-semibold text-slate-600 pb-2 border-b-2 border-slate-900">
                    <div className="col-span-6">Description</div>
                    <div className="col-span-2 text-right">Qty</div>
                    <div className="col-span-2 text-right">Unit price</div>
                    <div className="col-span-2 text-right">Amount</div>
                  </div>

                  <div className="grid grid-cols-12 text-xs text-slate-900 py-3 border-b border-slate-200">
                    <div className="col-span-6 space-y-0.5">
                      <p className="font-semibold text-slate-900">{selectedInvoice.item}</p>
                      <p className="text-[11px] text-slate-500">Service Period: {selectedInvoice.date}</p>
                    </div>
                    <div className="col-span-2 text-right font-medium">1</div>
                    <div className="col-span-2 text-right font-medium">{selectedInvoice.amount}</div>
                    <div className="col-span-2 text-right font-bold text-slate-900">{selectedInvoice.amount}</div>
                  </div>

                  {/* Summary Totals right aligned */}
                  <div className="flex justify-end mt-4">
                    <div className="w-64 space-y-2 text-xs">
                      <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                        <span>Subtotal</span>
                        <span className="font-medium">{selectedInvoice.amount}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100 text-slate-700">
                        <span>Total</span>
                        <span className="font-medium">{selectedInvoice.amount}</span>
                      </div>
                      <div className="flex justify-between py-1 font-bold text-slate-900 text-sm">
                        <span>Amount paid</span>
                        <span className="font-bold text-slate-900">{selectedInvoice.amount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-3 sticky bottom-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="h-9 text-xs font-semibold gap-1.5 border-slate-300 hover:bg-slate-100"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  Print
                </Button>
                <Button
                  size="sm"
                  onClick={() => downloadInvoicePDFDirect(selectedInvoice)}
                  className="h-9 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white gap-1.5"
                >
                  <Download className="w-4 h-4 text-white" />
                  Download PDF
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedInvoice(null)}
                  className="h-9 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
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

export default CompanyManagement;