import React from "react";
import { useNavigate } from "react-router-dom";

export interface PageHeaderBreadcrumbProps {
    title: string;
    items?: Array<{ label: string; onClick?: () => void }>;
    className?: string;
    onDashboardClick?: () => void;
    children?: React.ReactNode;
}

export const PageHeaderBreadcrumb: React.FC<PageHeaderBreadcrumbProps> = ({
    title,
    items,
    className = "",
    onDashboardClick,
    children,
}) => {
    const navigate = useNavigate();

    const handleDashboard = () => {
        if (onDashboardClick) {
            onDashboardClick();
            return;
        }
        // Dispatch events to notify active dashboard container
        window.dispatchEvent(new CustomEvent("dashboard-navigate", { detail: "overview" }));
        window.dispatchEvent(new CustomEvent("admin-tab-change", { detail: "overview" }));
        window.dispatchEvent(new CustomEvent("employer-navigate", { detail: "overview" }));
        window.dispatchEvent(new CustomEvent("worker-navigate", { detail: "overview" }));
        window.dispatchEvent(new CustomEvent("company-navigate", { detail: "overview" }));
        window.dispatchEvent(new CustomEvent("police-navigate", { detail: "overview" }));
        localStorage.setItem("admin_active_tab", "overview");
        localStorage.setItem("employer_active_tab", "overview");

        const params = new URLSearchParams(window.location.search);
        if (params.has("tab")) {
            params.set("tab", "overview");
            navigate({ search: params.toString() }, { replace: true });
        }
    };

    // Table pages: one big bold title, no breadcrumb and no description.
    void items;
    void handleDashboard;
    return (
        <div className={`ek-page-title flex items-center justify-between gap-4 pt-2 pb-3 ${className}`}>
            <h1
                className="text-[30px] md:text-[34px] font-bold leading-tight tracking-[-0.02em] text-[#1f2a37] m-0"
                style={{ fontFamily: "'Golos Text', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", fontSize: 34, fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.02em", color: "#1f2a37" }}
            >
                {title}
            </h1>

            {children && (
                <div className="flex items-center gap-3 shrink-0">
                    {children}
                </div>
            )}
        </div>
    );
};

export default PageHeaderBreadcrumb;
