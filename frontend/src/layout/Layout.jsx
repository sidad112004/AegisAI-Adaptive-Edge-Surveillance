import React from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Navbar } from "./Navbar";

export function Layout() {
    return (
        <div className="flex min-h-screen w-full bg-background overflow-hidden relative">
            <Sidebar />
            <div className="flex flex-col flex-1 w-full max-h-screen overflow-hidden">
                <Navbar />
                <main className="flex-1 w-full overflow-y-auto bg-muted/20 p-4 md:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
