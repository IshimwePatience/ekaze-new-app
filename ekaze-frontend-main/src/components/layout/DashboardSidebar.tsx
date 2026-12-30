import { useState } from "react";
import {
  ChevronRight,
  ChevronDown,
  Menu,
  HelpCircle,
  ArrowLeftToLine,
  ArrowRightToLine,
} from "lucide-react";
import {
  ConsoleGridIcon,
  ConsoleSlidersIcon,
  ConsoleBarChartIcon,
  ConsoleClockIcon,
  ConsoleBillingIcon,
  ConsoleShieldUserIcon,
  ConsoleCartIcon,
  ConsoleApiIcon,
  ConsoleSparkleIcon,
  ConsoleCpuIcon,
  ConsoleBuildingIcon,
  ConsoleUserCheckIcon,
  ConsoleUsersIcon,
  ConsoleLayersIcon,
  ConsoleAlertIcon,
  ConsoleBriefcaseIcon,
  ConsoleFileTextIcon,
  ConsoleCalendarIcon
} from "@/components/ui/ConsoleSidebarIcons";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth, useCurrentUser } from "@/hooks/useAuth";
import logo from "@/assets/reallogo.png";

export interface SidebarItem {
  id: string;
  label: string;
  icon: any;
  subItems?: Array<{ id: string; label: string }>;
}

export interface SidebarGroup {
  category: string;
  items: SidebarItem[];
}

interface DashboardSidebarProps {
  role?: string;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  isCollapsed: boolean;
  onToggleCollapse?: () => void;
}

export const DashboardSidebar = ({
  role = "admin",
  activeTab,
  onTabChange,
  isCollapsed,
  onToggleCollapse,
}: DashboardSidebarProps) => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const { data: currentUserData } = useCurrentUser();
  const user = currentUserData?.data?.user || currentUserData?.user || authUser || {};

  const isStationAdmin = Boolean(
    (user as any)?.policeProfile?.is_station_admin || (user as any)?.role_profile?.is_station_admin
  );

  const isVipDriver = (user as any)?.worker?.driver_category === "vip_cars";
  const isVipCompany = ((user as any)?.company_category ?? (user as any)?.company?.company_category) === "vip_cars";

  const workerPrefs = (user as any)?.worker?.work_type_preferences
    || (user as any)?.work_type_preferences
    || (user as any)?.workerProfile?.work_type_preferences
    || [];
  const isPartialWorker = (Array.isArray(workerPrefs) && workerPrefs.some((p: string) => {
    const s = String(p).toLowerCase();
    return s.includes("part_time") || s.includes("partial") || s.includes("part-time");
  })) || (typeof workerPrefs === "string" && (
    workerPrefs.toLowerCase().includes("part_time") ||
    workerPrefs.toLowerCase().includes("partial") ||
    workerPrefs.toLowerCase().includes("part-time")
  ));

  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({ overview: true });

  const toggleExpand = (itemId: string) => {
    setExpandedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  // Real platform role-specific menu groups for ALL users
  const getRoleMenuGroups = (): SidebarGroup[] => {
    switch (role.toLowerCase()) {
      case "employer":
        return [
          {
            category: "OVERVIEW",
            items: [
              {
                id: "overview",
                label: "Dashboard",
                icon: ConsoleGridIcon,
              },
            ],
          },
          {
            category: "WORKFORCE",
            items: [
              { id: "active", label: "Workers", icon: ConsoleUserCheckIcon },
            ],
          },
          {
            category: "FINANCE & SAFETY",
            items: [
              { id: "payments", label: "Payments & Ledger", icon: ConsoleBillingIcon },
              { id: "incidents", label: "Incident Reports", icon: ConsoleAlertIcon },
              { id: "calendar", label: "Worker Calendar", icon: ConsoleCalendarIcon },
            ],
          },
          {
            category: "ACCOUNT",
            items: [
              { id: "profile", label: "Employer Settings", icon: ConsoleSlidersIcon },
            ],
          },
        ];

      case "worker":
        return [
          {
            category: "OVERVIEW",
            items: [
              {
                id: "dashboard",
                label: "Dashboard",
                icon: ConsoleGridIcon,
              },
              {
                id: "work-history",
                label: "Work History",
                icon: ConsoleBriefcaseIcon,
              },
              ...(isVipDriver ? [{ id: "my-trips", label: "My Trips", icon: ConsoleClockIcon }] : []),
              {
                id: "incidents",
                label: "Incident Reports",
                icon: ConsoleAlertIcon,
              },
            ],
          },
          {
            category: "PROFILE",
            items: [
              { id: "profile", label: "My Profile", icon: ConsoleSlidersIcon },
            ],
          },
        ];

      case "company":
        return [
          {
            category: "OVERVIEW",
            items: [
              { id: "overview", label: "Company Overview", icon: ConsoleGridIcon },
            ],
          },
          {
            category: "WORKFORCE MANAGEMENT",
            items: [
              { id: "workers", label: "Registered Drivers", icon: ConsoleUserCheckIcon },
              ...(isVipCompany ? [{ id: "abasare-trips", label: "Abasare Trips", icon: ConsoleClockIcon }] : []),
            ],
          },
          {
            category: "FINANCIALS & SAFETY",
            items: [
              { id: "revenue", label: "Card Payments", icon: ConsoleBillingIcon },
              { id: "incidents", label: "Incident Management", icon: ConsoleAlertIcon },
            ],
          },
          {
            category: "CONFIGURE",
            items: [
              { id: "profile", label: "Company Profile", icon: ConsoleFileTextIcon },
            ],
          },
        ];

      case "police":
        return [
          {
            category: "OVERVIEW",
            items: [
              { id: "overview", label: "Inspectorate Overview", icon: ConsoleGridIcon },
            ],
          },
          {
            category: "ABASARE (VIP CARS)",
            items: [
              { id: "abasare-dashboard", label: "Abasare Dashboard", icon: ConsoleBarChartIcon },
              { id: "abasare", label: "Abasare Drivers", icon: ConsoleUserCheckIcon },
              { id: "abasare-trips", label: "Abasare Trips", icon: ConsoleClockIcon },
              { id: "street-reports", label: "Street Reports", icon: ConsoleAlertIcon },
              ...(isStationAdmin ? [{ id: "officers", label: "Police Officers", icon: ConsoleShieldUserIcon }] : []),
            ],
          },
          {
            category: "SAFETY & DETECT",
            items: [
              { id: "incidents", label: "Incident Reports", icon: ConsoleAlertIcon },
              { id: "statistics", label: "Crime Statistics", icon: ConsoleBarChartIcon },
            ],
          },
          {
            category: "ACCOUNT",
            items: [
              { id: "profile", label: "Officer Profile", icon: ConsoleSlidersIcon },
            ],
          },
        ];

      case "supervisor":
        return [
          {
            category: "OVERVIEW",
            items: [
              { id: "overview", label: "Supervisor Overview", icon: ConsoleGridIcon },
            ],
          },
          {
            category: "DISTRICT JURISDICTION",
            items: [
              { id: "incidents", label: "District Incidents", icon: ConsoleAlertIcon },
              { id: "workforce", label: "District Workforce", icon: ConsoleUsersIcon },
            ],
          },
          {
            category: "ACCOUNT",
            items: [
              { id: "profile", label: "Supervisor Settings", icon: ConsoleSlidersIcon },
            ],
          },
        ];

      // Default: Admin Menu Groups
      default:
        return [
          {
            category: "OVERVIEW",
            items: [
              {
                id: "overview",
                label: "Dashboard",
                icon: ConsoleGridIcon,
              },
            ],
          },
          {
            category: "WORKFORCE & USERS",
            items: [
              { id: "companies", label: "Companies", icon: ConsoleBuildingIcon },
              { id: "users", label: "User Access & Roles", icon: ConsoleUsersIcon },
            ],
          },
          {
            category: "DETECT & MONITOR",
            items: [
              { id: "incidents", label: "Incident Reports", icon: ConsoleAlertIcon },
              { id: "abasare-trips", label: "Abasare Trips", icon: ConsoleClockIcon },
              { id: "street-reports", label: "Street Reports", icon: ConsoleLayersIcon },
              { id: "help-center", label: "Help & Feedback Center", icon: HelpCircle },
            ],
          },
          {
            category: "CONFIGURE",
            items: [
              { id: "settings", label: "System Configurations", icon: ConsoleSlidersIcon },
            ],
          },
        ];
    }
  };

  const menuGroups = getRoleMenuGroups();

  const allItems = menuGroups.flatMap((group) => group.items);

  return (
    <aside
      className={cn(
        "ek-sidebar bg-[#f8fafd] text-[#1f1f1f] flex flex-col h-full transition-all duration-300 z-30 select-none shrink-0 border-r-0",
        isCollapsed ? "w-16 px-1.5" : "w-64 min-w-[256px] pr-3"
      )}
    >
      {/* Navigation Links List (Gmail-style flat continuous list, no partitions) */}
      <nav className="flex-1 py-2 overflow-y-auto">
        {allItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id || item.subItems?.some((sub) => sub.id === activeTab);
          const isExpanded = expandedItems[item.id];

          return (
            <div key={item.id} className="w-full">
              <div
                onClick={() => {
                  onTabChange(item.id);
                  if (item.subItems) toggleExpand(item.id);
                }}
                className={cn(
                  "ek-side-item flex items-center justify-between transition-colors cursor-pointer group",
                  isActive && "is-active",
                  isCollapsed
                    ? "h-9 w-9 mx-auto justify-center rounded-full my-0.5"
                    : "h-8 w-full rounded-r-full pl-6 pr-3",
                  isActive
                    ? "bg-[#d3e3fd] text-[#001d35] font-semibold"
                    : "text-[#1f1f1f] hover:bg-[#e9eef6] font-normal"
                )}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Icon
                    className={cn(
                      "w-[18px] h-[18px] shrink-0",
                      isActive ? "text-[#001d35]" : "text-[#444746]"
                    )}
                  />
                  {!isCollapsed && (
                    <span className="truncate text-[14px] leading-5 tracking-[0.005em]">
                      {item.label}
                    </span>
                  )}
                </div>

                {!isCollapsed && item.subItems && (
                  <div className="flex items-center gap-1 shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-[#444746]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#444746]" />
                    )}
                  </div>
                )}
              </div>

              {/* Accordion Sub-items */}
              {!isCollapsed && item.subItems && isExpanded && (
                <div className="w-full space-y-0.5 pl-6 my-0.5">
                  {item.subItems.map((sub) => {
                    const isSubActive = activeTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => onTabChange(sub.id)}
                        className={cn(
                          "ek-side-item ek-side-sub w-full text-left text-[13px] h-8 pl-8 pr-3 rounded-r-full transition-colors cursor-pointer",
                          isSubActive && "is-active",
                          isSubActive
                            ? "bg-[#d3e3fd] text-[#001d35] font-semibold"
                            : "text-[#444746] hover:bg-[#e9eef6] hover:text-[#1f1f1f] font-normal"
                        )}
                      >
                        {sub.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Collapse at the bottom, like the console design */}
      {onToggleCollapse && (
        <div className="py-2 border-t border-white/10">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "ek-side-item flex items-center gap-4 cursor-pointer",
              isCollapsed ? "h-9 w-9 mx-auto justify-center" : "h-8 w-full pl-6 pr-3"
            )}
          >
            {isCollapsed ? (
              <ArrowRightToLine className="w-[18px] h-[18px] shrink-0" />
            ) : (
              <>
                <ArrowLeftToLine className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate text-[14px] leading-5">Collapse sidebar</span>
              </>
            )}
          </button>
        </div>
      )}
    </aside>
  );
};

export default DashboardSidebar;
