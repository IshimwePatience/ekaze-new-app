import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  MoreVertical,
  X,
  CreditCard,
  AlertCircle,
  Download,
  Eye,
  FileSpreadsheet,
} from "lucide-react";
import { useCompanyTransactions } from "@/hooks/useCompanyTransactions";
import { format } from "date-fns";
import { StudioFilterBar, type FilterCategory } from "@/components/common/StudioFilterBar";
import { YouTubeStudioPagination } from "@/components/common/YouTubeStudioPagination";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { CustomDropdown } from "@/components/ui/custom-dropdown";
import { TableBulkActionBar, PinnedIndicator, useTablePin } from "@/components/common/TableBulkActionBar";
import { useAuth } from "@/hooks/useAuth";
import { downloadInvoiceOrReceiptPDF } from "@/lib/invoicePdf";
import CompanyTransactionDetailsModal from "./CompanyTransactionDetailsModal";
import { companyTransactionApi } from "@/api/companyTransactionService";
import type { CompanyTransactionFilters, CompanyTransactionItem } from "@/types/company-transaction.types";

const CompanyTransactions = () => {
  const { user } = useAuth();
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [selectedTransactionId, setSelectedTransactionId] = useState<number | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const filters: CompanyTransactionFilters = {
    status: "completed",
    search: searchTerm || undefined,
    per_page: perPage,
  };

  const { data, isLoading, isError } = useCompanyTransactions(currentPage, filters);

  const transactions: CompanyTransactionItem[] = useMemo(() => {
    const rawList = data?.data?.data || [];
    // Only show successful payments as requested
    const list = rawList.filter(
      (t) =>
        t.status === "completed" ||
        t.status === "successful" ||
        t.status === "paid"
    );
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter(
      (t) =>
        t.transaction_id?.toLowerCase().includes(term) ||
        t.payment_reference?.toLowerCase().includes(term) ||
        (t as any).payment_phone?.includes(term) ||
        (t as any).phone_number?.includes(term)
    );
  }, [data?.data?.data, searchTerm]);

  const pagination = data?.data;
  const { isPinned, togglePinIds, areAllPinned, sortWithPinned, pinFilterProps } = useTablePin("company_transactions");
  const displayedTransactions = useMemo(
    () => sortWithPinned(transactions, (t) => t.id),
    [sortWithPinned, transactions]
  );

  // Currency Formatter
  const formatCurrency = (amount: string | number): string => {
    const num = typeof amount === "string" ? parseFloat(amount) : amount;
    return new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: "RWF",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num || 0);
  };

  const currentListIds = useMemo(() => transactions.map((t) => t.id), [transactions]);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(currentListIds);
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export handler
  const handleExport = async (fmt: "csv" | "pdf" | "json" = "pdf") => {
    try {
      const blob = await companyTransactionApi.exportTransactions(fmt, {
        status: "completed",
      });
      const mimeTypes = { json: "application/json", csv: "text/csv", pdf: "application/pdf" };
      const url = window.URL.createObjectURL(new Blob([blob], { type: mimeTypes[fmt] }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `card-payments-report-${format(new Date(), "yyyy-MM-dd")}.${fmt}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const filterCategories: FilterCategory[] = [];

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-300">
      {/* Top Page Header Breadcrumb */}
      <div className="flex items-center justify-between pb-1">
        <PageHeaderBreadcrumb title="Card Payments" />
      </div>

      {/* Main Flat Studio Layout */}
      <div className="w-full bg-white border-t border-slate-200">
        {selectedIds.length === 0 ? (
          <StudioFilterBar
            {...pinFilterProps}
            categories={filterCategories}
            activeFilters={{
              status: statusFilter,
            }}
            onFilterChange={(catId, val) => {
              if (catId === "status") setStatusFilter(val);
              setCurrentPage(1);
              setSelectedIds([]);
            }}
            searchTerm={searchTerm}
            searchPlaceholder="Search in Transactions..."
            onSearchChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            onClearAll={() => {
              setSearchTerm("");
              setStatusFilter("all");
              setCurrentPage(1);
              setSelectedIds([]);
            }}
          />
        ) : (
          <TableBulkActionBar
            selectedCount={selectedIds.length}
            totalCount={currentListIds.length}
            allSelected={selectedIds.length === currentListIds.length}
            onClearSelection={() => setSelectedIds([])}
            onToggleSelectAll={() => handleSelectAll(selectedIds.length < currentListIds.length)}
            allPinned={areAllPinned(selectedIds)}
            onTogglePin={() => togglePinIds(selectedIds)}
          >
            <button
              type="button"
              onClick={() => handleExport("csv")}
              className="h-8 px-3.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300/80 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </TableBulkActionBar>
        )}

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="py-6 space-y-3">
            <Skeleton className="h-9 w-full rounded-none" />
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-none" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-900 font-sans">
              Error loading card payment records
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-sans">
              Please try refreshing the page.
            </p>
          </div>
        ) : transactions.length === 0 ? (
          <CharacterIllustration
            type="transactions"
            title="No card payments recorded"
            description={
              searchTerm || statusFilter !== "all"
                ? "No card payment records match your filters."
                : "When you pay for driver cards using MTN MoMo, payment records will appear here."
            }
            action={
              searchTerm || statusFilter !== "all" ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm("");
                    setStatusFilter("all");
                  }}
                  className="rounded border-slate-300 font-medium text-xs h-8 cursor-pointer"
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto w-full">
            <Table className="w-full min-w-[850px] border-collapse">
              <TableHeader className="bg-transparent border-b border-slate-200">
                <TableRow className="hover:bg-transparent border-b border-slate-200">
                  <TableHead className="w-10 pl-4 py-3">
                    <Checkbox
                      checked={
                        transactions.length > 0 && selectedIds.length === transactions.length
                      }
                      onCheckedChange={(checked) => handleSelectAll(!!checked)}
                      className="border-slate-400 rounded-sm"
                    />
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    Cards Paid For
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    MTN MoMo Number
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    Amount Paid
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    Payment Method
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3">
                    Date Paid
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-900 font-sans py-3 text-right pr-2">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedTransactions.map((transaction) => {
                  const isSelected = selectedIds.includes(transaction.id);
                  const isSuccess =
                    transaction.status === "completed" ||
                    transaction.status === "successful" ||
                    transaction.status === "paid";
                  const isPending =
                    transaction.status === "pending" || transaction.status === "waiting";
                  const cardsCount =
                    (transaction as any)?.metadata?.worker_ids?.length ||
                    (transaction as any)?.metadata?.requested_worker_ids?.length ||
                    1;
                  const phoneNum =
                    (transaction as any)?.payment_phone ||
                    (transaction as any)?.phone_number ||
                    (transaction as any)?.metadata?.pay_phone ||
                    transaction.user?.phone ||
                    "—";
                  const receiptPayload = {
                    invoiceNo:
                      transaction.payment_reference ||
                      transaction.transaction_id ||
                      `TX-${transaction.id}`,
                    item: `Platform ID Card Verification Fee (${cardsCount} ${cardsCount === 1 ? "Driver Card" : "Driver Cards"})`,
                    amount: `${Number(transaction.amount || 0).toLocaleString()} RWF`,
                    paymentChannel: "MTN Mobile Money",
                    date: transaction.created_at
                      ? format(new Date(transaction.created_at), "MMM dd, yyyy")
                      : format(new Date(), "MMM dd, yyyy"),
                    clientName:
                      (user as any)?.company?.company_name ||
                      user?.name ||
                      "Company",
                    clientType: "Company" as const,
                  };

                  return (
                    <TableRow
                      key={transaction.id}
                      className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${
                        isSelected ? "bg-blue-50/50" : ""
                      }`}
                    >
                      <TableCell className="pl-4 py-3">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => handleToggleSelect(transaction.id)}
                          className="border-slate-400 rounded-sm"
                        />
                      </TableCell>

                      {/* Cards Paid For */}
                      <TableCell className="py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-normal text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                            {cardsCount} {cardsCount === 1 ? "Driver Card" : "Driver Cards"}
                          </span>
                          {isPinned(transaction.id) && <PinnedIndicator />}
                        </div>
                      </TableCell>

                      {/* MTN MoMo Number */}
                      <TableCell className="py-3">
                        <span className="text-xs font-medium text-slate-800 font-sans">
                          {phoneNum}
                        </span>
                      </TableCell>

                      {/* Amount Paid */}
                      <TableCell className="py-3">
                        <span className="text-xs font-bold text-slate-900 font-sans">
                          {formatCurrency(transaction.amount)}
                        </span>
                      </TableCell>

                      {/* Payment Method */}
                      <TableCell className="py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#ffcc00] text-black">
                            MTN
                          </span>
                          <span className="text-xs font-medium text-slate-700">MoMo</span>
                        </div>
                      </TableCell>

                      {/* Status */}
                      <TableCell className="py-3">
                        {isSuccess ? (
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded capitalize inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Completed
                          </span>
                        ) : isPending ? (
                          <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded capitalize">
                            Pending
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded capitalize">
                            {transaction.status || "Failed"}
                          </span>
                        )}
                      </TableCell>

                      {/* Date */}
                      <TableCell className="py-3">
                        <span className="text-xs text-slate-600 font-sans">
                          {transaction.created_at
                            ? format(new Date(transaction.created_at), "MMM dd, yyyy 'at' h:mm a")
                            : "—"}
                        </span>
                      </TableCell>

                      {/* Actions */}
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
                              onClick: () => downloadInvoiceOrReceiptPDF(receiptPayload, "Invoice"),
                            },
                            {
                              label: "Download Receipt",
                              onClick: () => downloadInvoiceOrReceiptPDF(receiptPayload, "Receipt"),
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

        {/* Bottom Pagination */}
        {pagination && pagination.total > 0 && (
          <YouTubeStudioPagination
            currentPage={currentPage}
            lastPage={pagination.last_page}
            perPage={perPage}
            total={pagination.total}
            onPageChange={(page) => setCurrentPage(page)}
            onPerPageChange={(newPerPage) => setPerPage(newPerPage)}
          />
        )}
      </div>

      <CompanyTransactionDetailsModal
        transactionId={selectedTransactionId}
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedTransactionId(null);
        }}
      />
    </div>
  );
};

export default CompanyTransactions;