import React from 'react'
import { Camera, RefreshCw, Radio } from 'lucide-react'

export default function LiveSection() {
    return (
        <div className="relative bg-slate-100 rounded-xl overflow-hidden aspect-video shadow-sm border border-slate-200 flex flex-col items-center justify-center group">

            {/* Overlay Toolbar UI */}
            <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-start pointer-events-none">
                <div className="flex items-center gap-2 text-xs font-bold bg-white/90 shadow-sm backdrop-blur-sm text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 pointer-events-auto cursor-pointer hover:bg-white transition-colors">
                    <Camera size={14} className="text-slate-500" />
                    <span>Cam 01 - Main Entrance (UI ONLY)</span>
                </div>

                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider bg-red-50 border border-red-200 text-red-600 px-3 py-1.5 rounded-full shadow-sm">
                    <Radio size={12} className="animate-pulse" />
                    LIVE
                </div>
            </div>

            {/* Empty State UI */}
            <div className="text-center text-slate-500 flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center shadow-sm">
                    <Camera size={28} className="text-slate-400" />
                </div>
                <div>
                    <p className="text-lg font-bold text-slate-700">Live CCTV Offline</p>
                    <p className="text-sm mt-1 max-w-sm text-slate-500">Connect a camera stream to monitor this feed.</p>
                </div>

                <div className="flex gap-3 mt-4">
                    <button className="btn btn-primary" disabled>
                        Start Stream
                    </button>
                    <button className="btn btn-outline" disabled>
                        Stop
                    </button>
                </div>
            </div>

        </div>
    )
}
