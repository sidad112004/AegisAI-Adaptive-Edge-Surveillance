import React from 'react'
import { Activity, BellOff } from 'lucide-react'

export default function LiveAlertPanel() {
    return (
        <div className="card h-[500px] flex flex-col bg-white border border-slate-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                    <Activity className="text-slate-500" size={20} />
                    <h2 className="text-lg font-bold text-slate-800 leading-none">Live Alerts</h2>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-200 text-slate-600 px-2 py-1 rounded">UI Only</span>
            </div>

            <div className="p-5 flex-1 overflow-y-auto bg-slate-50/30 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                    <BellOff size={28} className="text-slate-300" />
                </div>
                <p className="text-slate-600 font-medium">No live feed active</p>
                <p className="text-sm text-slate-400 mt-1">Real-time alerts will appear here</p>
            </div>
        </div>
    )
}
