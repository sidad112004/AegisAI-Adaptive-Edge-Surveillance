import React from 'react'
import { NavLink } from 'react-router-dom'
import { Video, Cctv, LayoutDashboard, Mail, ShieldAlert, UploadCloud } from 'lucide-react'

export default function Sidebar() {
    return (
        <aside className="w-64 bg-white border-r border-slate-200 h-[calc(100vh-73px)] sticky top-[73px] flex flex-col hidden md:flex">
            <div className="p-6 pb-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Modules</p>

                <nav className="flex flex-col gap-2">
                    <NavLink
                        to="/recorded"
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                            ${isActive
                                ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <Video size={18} className="opacity-80" />
                        Recorded Analysis
                    </NavLink>

                    <NavLink
                        to="/live"
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                            ${isActive
                                ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <Cctv size={18} className="opacity-80" />
                        Live CCTV
                    </NavLink>

                    <NavLink
                        to="/suspicious-activity"
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                            ${isActive
                                ? 'bg-rose-50 text-rose-700 shadow-sm border border-rose-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <ShieldAlert size={18} className="opacity-80" />
                        Suspicious Activity
                    </NavLink>

                    <NavLink
                        to="/email-logs"
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                            ${isActive
                                ? 'bg-purple-50 text-purple-700 shadow-sm border border-purple-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <Mail size={18} className="opacity-80" />
                        Email Logs
                    </NavLink>

                    <NavLink
                        to="/upload-dataset"
                        className={({ isActive }) => `
                            flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200
                            ${isActive
                                ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100/50'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }
                        `}
                    >
                        <UploadCloud size={18} className="opacity-80" />
                        Upload Dataset
                    </NavLink>
                </nav>
            </div>

            <div className="mt-auto p-6 border-t border-slate-100">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
                    <LayoutDashboard size={20} className="text-slate-400" />
                    <div>
                        <p className="text-xs font-bold text-slate-800">Workspace</p>
                        <p className="text-[10px] text-slate-500 font-medium">Local Environment</p>
                    </div>
                </div>
            </div>
        </aside>
    )
}
