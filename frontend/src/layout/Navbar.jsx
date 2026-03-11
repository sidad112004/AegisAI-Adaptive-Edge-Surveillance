import React from "react";
import { ShieldAlert, Sun, Moon } from "lucide-react";
import { Button } from "../components/ui/Button";
import { useTheme } from "../context/ThemeContext";

export function Navbar() {
    const { theme, toggleTheme } = useTheme();

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/80 backdrop-blur-md px-4 sm:px-6 shadow-sm">
            {/* Mobile logo */}
            <div className="flex items-center gap-2 font-semibold md:hidden">
                <ShieldAlert className="h-6 w-6 text-primary" />
                <span className="text-lg tracking-tight font-bold">AegisAI</span>
            </div>

            {/* Right side: theme toggle */}
            <div className="flex items-center gap-2 ml-auto">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleTheme}
                    className="rounded-full h-9 w-9 hover:bg-primary/10 transition-colors"
                    title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                    {theme === 'dark' ? (
                        <Sun className="h-5 w-5 text-amber-400" />
                    ) : (
                        <Moon className="h-5 w-5 text-slate-600" />
                    )}
                </Button>
            </div>
        </header>
    );
}
