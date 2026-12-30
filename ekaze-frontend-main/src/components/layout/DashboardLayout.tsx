import { useState, useEffect, ReactNode } from "react";
import { DashboardNavbar } from "./DashboardNavbar";
import { DashboardSidebar } from "./DashboardSidebar";
import { AskEkazeRightSidebar } from "./AskEkazeRightSidebar";
import DashboardTopAlertBanner from "./DashboardTopAlertBanner";
import { SetInitialPasswordModal } from "@/components/common/SetInitialPasswordModal";
import { useAuth } from "@/hooks/useAuth";
import { useSocketNotifications } from "@/hooks/useSocketNotifications";
import { useNavigate } from "react-router-dom";
import whiteLogo from "@/assets/White Logo.png";
import "./ek-console.css";
import { TableImageViewer } from "./TableImageViewer";

interface DashboardLayoutProps {
  role?: string;
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: ReactNode;
}

export const DashboardLayout = ({
  role = "admin",
  activeTab,
  onTabChange,
  children,
}: DashboardLayoutProps) => {
  const navigate = useNavigate();
  // Listen for real-time notifications via WebSocket
  useSocketNotifications();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAiSidebarOpen, setIsAiSidebarOpen] = useState(() => {
    return localStorage.getItem("ekaze_ai_sidebar_open") === "true";
  });

  const { user } = useAuth();

  useEffect(() => {
    if (user && !user.mfa_enabled) {
      const skipped = sessionStorage.getItem("mfa_prompt_skipped");
      const shown = sessionStorage.getItem(`mfa_post_login_shown_${user.id}`);
      if (!skipped && !shown) {
        const timer = setTimeout(() => {
          sessionStorage.setItem(`mfa_post_login_shown_${user.id}`, "true");
          navigate("/mfa-setup");
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [user, navigate]);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => !prev);
  };

  const toggleAiSidebar = () => {
    setIsAiSidebarOpen((prev) => {
      const nextState = !prev;
      localStorage.setItem("ekaze_ai_sidebar_open", String(nextState));
      return nextState;
    });
  };

  const handleCloseAiSidebar = () => {
    setIsAiSidebarOpen(false);
    localStorage.setItem("ekaze_ai_sidebar_open", "false");
  };

  const [showPasswordModal, setShowPasswordModal] = useState(Boolean(user?.must_change_password));

  useEffect(() => {
    setShowPasswordModal(Boolean(user?.must_change_password));
  }, [user?.must_change_password]);

  return (
    <div className="ek-console h-screen w-screen overflow-hidden text-slate-800 flex font-sans selection:bg-[#c2e7ff] dashboard-app-layout select-none">
      {/* Left: dark full-height sidebar with the logo on top */}
      <div className="ek-sidebar-col flex flex-col h-full shrink-0">
        <a href="/" className={`ek-side-logo flex items-center h-16 shrink-0 ${isCollapsed ? "justify-center px-2" : "px-6"}`}>
          <img src={whiteLogo} alt="Ekaze" className={isCollapsed ? "h-6 w-6 object-cover object-left" : "h-7 w-auto object-contain"} />
        </a>
        <div className="flex-1 min-h-0">
          <DashboardSidebar
            role={role}
            activeTab={activeTab}
            onTabChange={onTabChange}
            isCollapsed={isCollapsed}
            onToggleCollapse={toggleSidebar}
          />
        </div>
      </div>

      {/* Right: top bar, then the page on a light grey background */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        <DashboardNavbar
          onToggleSidebar={toggleSidebar}
          onToggleAiSidebar={toggleAiSidebar}
          isAiSidebarOpen={isAiSidebarOpen}
          currentRole={role}
        />

        <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden relative">
          <div className="ek-page flex-1 flex flex-col min-w-0 h-full overflow-hidden transition-all">
            {/* Top Rotating Alert Ticker */}
            <DashboardTopAlertBanner role={role} onTabChange={onTabChange} />

            {/* Main View Area */}
            <main
              className={`flex-1 min-w-0 h-full overflow-y-auto overflow-x-auto transition-all duration-300 ${
                activeTab === "profile" || activeTab === "schedule" || activeTab === "calendar"
                  ? ""
                  : activeTab === "overview" || activeTab === "dashboard"
                  ? "p-4 md:p-6 lg:p-8"
                  : "px-4 md:px-6 lg:px-8 pt-4 pb-8"
              }`}
            >
              <div className={`w-full min-w-0 transition-all duration-300 ${isCollapsed ? "max-w-7xl mx-auto" : ""}`}>{children}</div>
            </main>
            <TableImageViewer />
          </div>

          {/* Docked Right AI Sidebar when toggled */}
          {isAiSidebarOpen && (
            <div className="w-full sm:w-[410px] shrink-0 h-full bg-white border-l border-slate-200 z-30 transition-all duration-300 animate-in slide-in-from-right flex flex-col overflow-hidden">
              <AskEkazeRightSidebar isOpen={isAiSidebarOpen} onClose={handleCloseAiSidebar} isDocked={true} />
            </div>
          )}
        </div>
      </div>

      {/* Force Set Initial Permanent Password Modal if temporary password was used */}
      <SetInitialPasswordModal
        isOpen={showPasswordModal}
        onSuccess={() => setShowPasswordModal(false)}
      />
    </div>
  );
};

export default DashboardLayout;
