import React from 'react'
import LiveSection from '../components/LiveSection'
import LiveAlertPanel from '../components/LiveAlertPanel'

export default function LivePage() {
    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500">
            <div className="flex gap-4 items-center mb-2">
                <div className="w-10 h-10 rounded-xl bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-600 font-bold shadow-sm">2</div>
                <div className="flex items-center gap-3">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">Live CCTV Footage</h2>
                        <p className="text-sm text-slate-500 mt-0.5">Monitor real-time security camera streams.</p>
                    </div>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <div className="flex flex-col xl:flex-row gap-6">
                    <div className="w-full xl:w-2/3">
                        <LiveSection />
                    </div>
                    <div className="w-full xl:w-1/3">
                        <LiveAlertPanel />
                    </div>
                </div>
            </div>
        </div>
    )
}
