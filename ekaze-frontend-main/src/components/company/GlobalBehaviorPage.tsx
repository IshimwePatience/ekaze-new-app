import React, { useState } from "react";
import {
  Search,
  ArrowLeft,
  Info,
  Star,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  Clock,
  CheckCircle2,
  Loader2,
  Building2,
  X,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DefaultAvatarSVG } from "@/components/common/DefaultAvatarSVG";
import { PageHeaderBreadcrumb } from "@/components/common/PageHeaderBreadcrumb";
import { CharacterIllustration } from "@/components/common/CharacterIllustration";
import { companyApi } from "@/api/companyService";
import { format } from "date-fns";
import { fleetCategoryLabel, isVipCategory } from "@/lib/fleetCategory";

interface GlobalBehaviorPageProps {
  onBack: () => void;
}

type SubView = "overview" | "basic" | "ratings" | "suspensions" | "incidents";

const SearchUserEngineIcon = () => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-16 h-16 mx-auto"
  >
    <circle cx="29" cy="27" r="19" stroke="#2478b8" strokeWidth="2.2" />
    <circle cx="29" cy="21" r="6" stroke="#2478b8" strokeWidth="2" />
    <path
      d="M17.5 39.5C19.5 34.5 23.8 32 29 32C34.2 32 38.5 34.5 40.5 39.5"
      stroke="#2478b8"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="43" cy="43" r="10" fill="white" stroke="#0f172a" strokeWidth="2" />
    <path
      d="M39 43H47M44 40L47 43L44 46"
      stroke="#2478b8"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M50.5 50.5L57 57"
      stroke="#0f172a"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

const resolvePhotoUrl = (p: string | null | undefined): string | undefined => {
  if (!p) return undefined;
  if (p.startsWith("http://") || p.startsWith("https://") || p.startsWith("data:")) return p;
  const base = import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL.replace(/\/api(\/v1)?\/?$/, "")
    : typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:5000"
    : "https://ekaze.benofinance.rw";
  return `${base}${p.startsWith("/") ? "" : "/"}${p}`;
};

const safeFormatDate = (val?: string | null) => {
  if (!val) return "—";
  try {
    return format(new Date(val), "MMM dd, yyyy 'at' hh:mm a");
  } catch {
    return String(val);
  }
};

export const GlobalBehaviorPage: React.FC<GlobalBehaviorPageProps> = ({ onBack }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [driverData, setDriverData] = useState<any | null>(null);
  const [subView, setSubView] = useState<SubView>("overview");

  const handleSearch = async (e?: React.FormEvent, overrideQuery?: string) => {
    if (e) e.preventDefault();
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q) return;
    if (overrideQuery) setSearchQuery(overrideQuery);

    try {
      setIsSearching(true);
      setSearchError("");
      setHasSearched(true);
      setSubmittedQuery(q);
      setSubView("overview");

      const res = await companyApi.searchDriverGlobalBehavior(q);
      if (res?.found && res?.data) {
        setDriverData(res.data);
      } else {
        setDriverData(null);
      }
    } catch (err: any) {
      setDriverData(null);
      setSearchError(
        err?.response?.data?.message || err?.message || "Failed to search driver behavior."
      );
    } finally {
      setIsSearching(false);
    }
  };

  // Sub-page breadcrumb label map
  const subViewTitleMap: Record<Exclude<SubView, "overview">, string> = {
    basic: "Basic Information & Company Status",
    ratings: "Ratings by Companies",
    suspensions: "Suspensions & Behavior",
    incidents: "Incidents & Misconduct",
  };

  // ── Drill-down Sub-views matching reference screenshots 5, 6, 7 ──
  if (driverData && subView !== "overview") {
    const subTitle = subViewTitleMap[subView];
    const ratings: any[] = Array.isArray(driverData.ratings) ? driverData.ratings : [];
    const suspensions: any[] = Array.isArray(driverData.suspensions) ? driverData.suspensions : [];
    const incidents: any[] = Array.isArray(driverData.incidents) ? driverData.incidents : [];

    return (
      <div className="fixed inset-0 z-[100] w-screen h-screen bg-white text-slate-900 font-sans overflow-y-auto animate-in fade-in duration-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-12">
          {/* Top Breadcrumb Bar matching dedicated view */}
          <div className="pb-4">
            <PageHeaderBreadcrumb
              title={subTitle}
              items={[
                {
                  label: "Global Behavior",
                  onClick: () => setSubView("overview"),
                },
              ]}
            >
              <button
                type="button"
                onClick={() => setSubView("overview")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            </PageHeaderBreadcrumb>
          </div>

        {/* Sub-view 1: Basic Information & Company Status */}
        {subView === "basic" && (
          <div className="max-w-4xl pt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6">
            <div>
              <div className="text-xs text-slate-500">Full Name</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.full_name || "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Role / Licence</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.driving_licence_type
                  ? `Driver (Permit Cat. ${driverData.driving_licence_type})`
                  : "Driver"}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Fleet Type</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.driver_category_label || fleetCategoryLabel(driverData.driver_category)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Driver&apos;s Licence</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.driving_licence_number || "—"}
                {driverData.driving_licence_expiry
                  ? ` (expires ${String(driverData.driving_licence_expiry).split("T")[0]})`
                  : ""}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">National ID / Passport</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.national_id || driverData.passport_number || "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">ID Card Number</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.card_number || "—"}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Phone Number</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.phone || "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Location</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {[driverData.district, driverData.province].filter(Boolean).join(", ") || "—"}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Company Status</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5">
                {driverData.is_suspended
                  ? `Suspended by ${driverData.suspended_by_company_name || "Partner Company"}`
                  : driverData.current_company?.company_name
                  ? `Active at ${driverData.current_company.company_name}`
                  : "Available / Independent"}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Verification Status</div>
              <div className="text-sm font-medium text-slate-900 mt-0.5 flex items-center gap-1.5">
                {driverData.is_verified ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Verified</span>
                  </>
                ) : (
                  <span className="text-slate-600">Unverified</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Sub-view 2: Ratings by Companies */}
        {subView === "ratings" && (
          <div className="max-w-4xl pt-2">
            {ratings.length === 0 ? (
              <CharacterIllustration
                type="search"
                title="No company ratings yet"
                description="Ratings given by different companies will appear here."
              />
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between py-3 px-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-slate-900">
                      {Number(driverData.average_rating || 0).toFixed(1)}
                    </span>
                    <div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= Math.round(Number(driverData.average_rating || 0))
                                ? "text-amber-400 fill-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Based on {ratings.length} company {ratings.length === 1 ? "review" : "reviews"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-slate-200 border-t border-slate-200">
                  {ratings.map((rev: any, idx: number) => {
                    const companyName = rev.company_name || rev.reviewer_name || "Partner Company";
                    const companyPhoto = resolvePhotoUrl(rev.reviewer_photo || rev.company_logo);
                    return (
                      <div key={rev.id || idx} className="py-4 flex items-start gap-3.5">
                        <Avatar className="h-9 w-9 border border-slate-200 shrink-0 rounded-lg">
                          <AvatarImage src={companyPhoto} className="object-cover" />
                          <AvatarFallback className="bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg">
                            {companyName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-slate-900">{companyName}</span>
                            <span className="text-xs text-slate-400">{safeFormatDate(rev.created_at)}</span>
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= (Number(rev.rating) || 0)
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-slate-300"
                                }`}
                              />
                            ))}
                            <span className="text-xs font-medium text-slate-600 ml-1">
                              {Number(rev.rating || 5).toFixed(1)}
                            </span>
                          </div>
                          {(rev.comment || rev.review) && (
                            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">
                              {rev.comment || rev.review}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sub-view 3: Suspensions & Behavior */}
        {subView === "suspensions" && (
          <div className="max-w-4xl pt-2">
            {suspensions.length === 0 ? (
              <CharacterIllustration
                type="search"
                title="No suspensions or behavior records"
                description="Any driver suspensions and behavior reasons recorded by companies will appear here."
              />
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {suspensions.map((item: any, idx: number) => {
                  const isActive = item.status === "suspended";
                  const companyName = item.company_name || "Partner Company";
                  const companyPhoto = resolvePhotoUrl(item.company_logo);
                  return (
                    <div key={item.id || idx} className="py-4 flex items-start gap-3.5">
                      <Avatar className="h-9 w-9 border border-slate-200 shrink-0 rounded-lg">
                        <AvatarImage src={companyPhoto} className="object-cover" />
                        <AvatarFallback className="bg-amber-50 text-amber-700 text-xs font-semibold rounded-lg">
                          <Building2 className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-slate-900">{companyName}</span>
                            {item.category && (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                                {item.category}
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isActive
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-slate-100 text-slate-600 border border-slate-200"
                              }`}
                            >
                              {isActive ? "Currently Suspended" : "Reactivated"}
                            </span>
                          </div>
                          <span className="text-xs text-slate-400">
                            {safeFormatDate(item.suspended_at)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-2 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                          <span className="font-semibold text-slate-900">Suspension Reason: </span>
                          {item.reason || "No reason specified."}
                        </p>
                        {item.reactivated_at && (
                          <p className="text-[11px] text-slate-500 mt-1.5">
                            Reactivated on {safeFormatDate(item.reactivated_at)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Sub-view 4: Incidents & Misconduct */}
        {subView === "incidents" && (
          <div className="max-w-4xl pt-2">
            {incidents.length === 0 ? (
              <CharacterIllustration
                type="search"
                title="No incident or misconduct reports"
                description="This driver has a clean misconduct record with no reported incidents."
              />
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {incidents.map((inc: any) => (
                  <div key={inc.id} className="py-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {inc.incident_number || `INC-${inc.id}`}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 capitalize">
                          {String(inc.incident_type || "incident").replace(/_/g, " ")}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 capitalize">
                          {inc.status || "reported"}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {safeFormatDate(inc.incident_date || inc.created_at)}
                      </span>
                    </div>
                    {inc.title && (
                      <div className="text-sm font-medium text-slate-900">{inc.title}</div>
                    )}
                    <p className="text-xs text-slate-600 leading-relaxed">{inc.description}</p>
                    <div className="text-[11px] text-slate-500">
                      Reported by: {inc.company_name || "System / Reporter"}
                      {inc.incident_location ? ` · ${inc.incident_location}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    );
  }

  // ── Main Search & Driver Profile Overview matching dedicated full-screen page ──
  const driverPhoto = resolvePhotoUrl(driverData?.profile_photo);
  const ratingsCount = Array.isArray(driverData?.ratings) ? driverData.ratings.length : 0;
  const suspensionsCount = Array.isArray(driverData?.suspensions) ? driverData.suspensions.length : 0;
  const incidentsCount = Array.isArray(driverData?.incidents) ? driverData.incidents.length : 0;

  return (
    <div className="fixed inset-0 z-[100] w-screen h-screen bg-white text-slate-900 font-sans overflow-y-auto animate-in fade-in duration-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-8 pb-14">
      {/* Top Header: Title on Left + Back pill button on Right */}
      <div className="max-w-4xl mx-auto pt-1 pb-5 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Global Behavior</h1>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>

      {/* Wide Search Bar Row */}
      <form
        onSubmit={handleSearch}
        className="max-w-4xl mx-auto flex items-center gap-2.5"
      >
        <div className="flex-1 flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-4 h-10 focus-within:border-[#2478b8] focus-within:ring-2 focus-within:ring-[#2478b8]/10 transition-all">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by National ID, Passport, driver's licence, ID Card (RW-CARD-000001) or name..."
            className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setHasSearched(false);
                setDriverData(null);
                setSearchError("");
              }}
              className="p-1 text-slate-400 hover:text-slate-600 rounded-full cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isSearching || !searchQuery.trim()}
          className="bg-[#2478b8] hover:bg-[#1b6296] disabled:opacity-50 text-white text-xs font-semibold px-6 h-10 rounded-full cursor-pointer transition-colors inline-flex items-center gap-2 shrink-0"
        >
          {isSearching && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>Search</span>
        </button>
      </form>

      {/* State 1: Loading */}
      {isSearching && (
        <div className="max-w-4xl mx-auto py-24 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-8 h-8 text-[#2478b8] animate-spin mb-3" />
          <p className="text-xs font-medium text-slate-600">
            Searching global driver records...
          </p>
        </div>
      )}

      {/* State 2: Initial Search Screen matching screenshot 1 */}
      {!isSearching && !hasSearched && (
        <div className="max-w-4xl mx-auto py-20 flex flex-col items-center justify-center text-center">
          <SearchUserEngineIcon />
          <h2 className="text-sm font-semibold text-slate-900 mt-4">
            Global Behavior Search Engine
          </h2>
          <p className="max-w-md text-xs text-slate-500 mt-1.5 leading-relaxed">
            Enter a driver&apos;s National ID, Passport, driver&apos;s licence number, ID Card number or
            name above to check their
            active company status, company ratings, suspension behavior, and misconduct clearance.
          </p>
        </div>
      )}

      {/* State 3: Not Found / Error */}
      {!isSearching && hasSearched && !driverData && (
        <div className="max-w-4xl mx-auto py-14">
          <CharacterIllustration
            type="search"
            title="No driver found"
            description={
              searchError ||
              `No registered driver matched "${submittedQuery}". Please verify the National ID, Passport, driver's licence number, ID Card number (RW-CARD-...) or name and try again.`
            }
          />
        </div>
      )}

      {/* State 4: Driver Found Overview matching screenshot 2 */}
      {!isSearching && driverData && (
        <div className="max-w-4xl mx-auto pt-8">
          {/* Centered Driver Hero */}
          <div className="flex flex-col items-center text-center">
            <Avatar className="h-20 w-20 border border-slate-200">
              <AvatarImage src={driverPhoto} alt={driverData.full_name} className="object-cover" />
              <AvatarFallback className="p-0 bg-transparent border-none">
                <DefaultAvatarSVG className="w-full h-full" />
              </AvatarFallback>
            </Avatar>

            <h2 className="text-lg font-bold text-slate-900 mt-3">
              {driverData.full_name}
            </h2>

            <p className="text-xs text-slate-500 mt-0.5">
              {driverData.national_id || driverData.passport_number || driverData.card_number}
            </p>

            <p className="text-xs font-medium text-teal-600 mt-0.5">
              {[
                driverData.driving_licence_type
                  ? `Driver · Permit ${driverData.driving_licence_type}`
                  : "Driver",
                driverData.card_number,
                driverData.phone,
              ]
                .filter(Boolean)
                .join("  |  ")}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isVipCategory(driverData.driver_category)
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {driverData.driver_category_label || fleetCategoryLabel(driverData.driver_category)}
              </span>
              {driverData.driving_licence_number && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white text-slate-700 border border-slate-200">
                  Licence: {driverData.driving_licence_number}
                </span>
              )}
            </div>
          </div>

          {Array.isArray(driverData.other_matches) && driverData.other_matches.length > 0 && (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="text-xs font-semibold text-slate-900">
                {driverData.other_matches.length} other driver
                {driverData.other_matches.length === 1 ? "" : "s"} also match &quot;{submittedQuery}&quot;
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Search by licence number or National ID to be sure, or open one of these:
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {driverData.other_matches.map((m: any) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSearch(undefined, m.card_number)}
                    className="px-3 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-100 text-[11px] text-slate-700 cursor-pointer transition-colors"
                  >
                    {m.full_name} · {fleetCategoryLabel(m.driver_category)}
                    {m.company_name ? ` · ${m.company_name}` : ""}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stacked List Rows */}
          <div className="mt-8 border-t border-slate-200 divide-y divide-slate-200">
            {/* Active Company / Suspension Notice Row */}
            <div className="py-3.5 px-2 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                {driverData.is_suspended ? (
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                ) : driverData.current_company?.company_name ? (
                  <Clock className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {driverData.is_suspended
                      ? `Suspended by ${driverData.suspended_by_company_name || "Registered Company"}`
                      : driverData.current_company?.company_name
                      ? `Registered at ${driverData.current_company.company_name}`
                      : "Available / No Active Company Suspension"}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {driverData.is_suspended
                      ? driverData.suspended_reason || "Account currently restricted by company."
                      : driverData.current_company?.company_name
                      ? "Check ratings, suspension history, and incident reports below."
                      : "Driver is currently available and has no active suspension lock."}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 1: Basic Information & Company Status */}
            <button
              type="button"
              onClick={() => setSubView("basic")}
              className="w-full py-4 px-2 flex items-center justify-between text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3.5">
                <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Basic Information & Company Status
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    See registration status, ID card number, and driver details here
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Row 2: Ratings by Companies */}
            <button
              type="button"
              onClick={() => setSubView("ratings")}
              className="w-full py-4 px-2 flex items-center justify-between text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3.5">
                <Star className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <span>Ratings by Companies</span>
                    {ratingsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                        {Number(driverData.average_rating || 0).toFixed(1)} ★ ({ratingsCount})
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    See ratings and performance reviews given by companies here
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Row 3: Suspensions & Behavior */}
            <button
              type="button"
              onClick={() => setSubView("suspensions")}
              className="w-full py-4 px-2 flex items-center justify-between text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3.5">
                <AlertTriangle className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <span>Suspensions & Behavior</span>
                    {suspensionsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                        {suspensionsCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    See suspension records and behavior reasons written by companies here
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            {/* Row 4: Incidents & Misconduct */}
            <button
              type="button"
              onClick={() => setSubView("incidents")}
              className="w-full py-4 px-2 flex items-center justify-between text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                    <span>Incidents & Misconduct</span>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                      {incidentsCount > 0 ? incidentsCount : "Clear"}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    See incident reports and misconduct clearance status here
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};

export default GlobalBehaviorPage;
