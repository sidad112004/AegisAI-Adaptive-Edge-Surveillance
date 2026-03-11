import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function Layout() {
    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50 h-[73px] flex-shrink-0">
                <div className="w-full px-6 h-full flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="bg-blue-600 w-8 h-8 rounded-lg flex items-center justify-center shadow-inner">
                            <span className="text-white font-bold text-lg leading-none">AI</span>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-800 leading-none">Smart Retail</h1>
                            <p className="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-1">Surveillance Dashboard</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-sm bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-[pulse_2s_ease-in-out_infinite]"></div>
                            <span className="font-semibold text-slate-600 text-xs">System Online</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex flex-1 overflow-hidden">
                <Sidebar />
                <main className="flex-1 overflow-y-auto bg-slate-50 p-6 md:p-8">
                    <div className="max-w-[1400px] mx-auto animate-in fade-in duration-500">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
