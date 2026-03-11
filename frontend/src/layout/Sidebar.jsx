import React, { useState } from "react";
import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";
import {
    LayoutDashboard,
    Video,
    Cctv,
    ShieldAlert,
    UserCheck,
    Database,
    MailWarning,
    Settings,
    Menu,
    ChevronLeft
} from "lucide-react";
import { Button } from "../components/ui/Button";

const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Video Analysis", href: "/video-analysis", icon: Video },
    { name: "Live Monitoring", href: "/live-monitoring", icon: Cctv },
    { name: "Threat Alerts", href: "/threat-alerts", icon: ShieldAlert },
    { name: "AI Review Queue", href: "/human-review", icon: UserCheck },
    { name: "Dataset Manager", href: "/dataset-manager", icon: Database },
    { name: "Notification Logs", href: "/notifications", icon: MailWarning },
];

export function Sidebar() {
    const [collapsed, setCollapsed] = useState(false);

    return (
        <aside className={cn(
            "relative hidden h-screen flex-col border-r bg-card shadow-sm transition-all duration-300 md:flex",
            collapsed ? "w-20" : "w-64"
        )}>
            <div className="flex h-16 items-center border-b px-4 py-4">
                <ShieldAlert className="h-8 w-8 text-primary flex-shrink-0" />
                {!collapsed && (
                    <div className="ml-3 flex flex-col overflow-hidden whitespace-nowrap">
                        <span className="text-lg font-bold tracking-tight">AegisAI</span>
                        <span className="text-[10px] uppercase text-muted-foreground font-semibold tracking-wider">Adaptive Edge Surveillance</span>
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-auto py-6 flex flex-col gap-1 px-3">
                {navItems.map((item) => (
                    <NavLink
                        key={item.href}
                        to={item.href}
                        className={({ isActive }) => cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all text-sm font-medium",
                            isActive
                                ? "bg-primary text-primary-foreground shadow"
                                : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                        title={collapsed ? item.name : undefined}
                    >
                        <item.icon className={cn("h-5 w-5 flex-shrink-0", collapsed && "mx-auto")} />
                        {!collapsed && <span>{item.name}</span>}
                    </NavLink>
                ))}
            </div>

            <div className="border-t p-4 flex flex-col gap-2">
                <NavLink
                    to="/settings"
                    className={({ isActive }) => cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 transition-all text-sm font-medium",
                        isActive
                            ? "bg-primary text-primary-foreground shadow"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                    title={collapsed ? "Settings" : undefined}
                >
                    <Settings className={cn("h-5 w-5 flex-shrink-0", collapsed && "mx-auto")} />
                    {!collapsed && <span>Settings</span>}
                </NavLink>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setCollapsed(!collapsed)}
                    className="mt-2 text-muted-foreground hover:text-foreground justify-center h-8"
                >
                    {collapsed ? <Menu className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </Button>
            </div>
        </aside>
    );
}
