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

    return (
        <div className={`flex items-center justify-between gap-4 py-1.5 ${className}`}>
            <div
                className="flex items-center flex-wrap text-[14px] font-normal leading-5 text-slate-700"
                style={{ fontFamily: "'Golos Text', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
            >
                <button
                    type="button"
                    onClick={handleDashboard}
                    className="text-[#1b6eb2] hover:text-[#155a93] hover:underline cursor-pointer transition-colors bg-transparent border-none p-0 font-medium text-[13.5px] leading-5"
                >
                    Dashboard
                </button>

                <span className="text-slate-400 mx-1.5 font-normal text-[13.5px] select-none">/</span>

                {items && items.length > 0 ? (
                    <>
                        {items.map((it, idx) => (
                            <React.Fragment key={idx}>
                                {it.onClick ? (
                                    <button
                                        type="button"
                                        onClick={it.onClick}
                                        className="text-[#1b6eb2] hover:text-[#155a93] hover:underline cursor-pointer transition-colors bg-transparent border-none p-0 font-medium text-[13.5px] leading-5"
                                    >
                                        {it.label}
                                    </button>
                                ) : (
                                    <span className="text-slate-600 font-normal text-[14px] leading-5">
                                        {it.label}
                                    </span>
                                )}
                                <span className="text-slate-400 mx-1.5 font-normal text-[13.5px] select-none">/</span>
                            </React.Fragment>
                        ))}
                        <span className="text-slate-800 font-normal text-[14px] leading-5">
                            {title}
                        </span>
                    </>
                ) : (
                    <span className="text-slate-800 font-normal text-[14px] leading-5">
                        {title}
                    </span>
                )}
            </div>

            {children && (
                <div className="flex items-center gap-3 shrink-0">
                    {children}
                </div>
            )}
        </div>
    );
};

export default PageHeaderBreadcrumb;
