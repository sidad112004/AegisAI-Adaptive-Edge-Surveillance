import React, { useEffect, useRef } from 'react'
import { AlertCircle, ShieldCheck } from 'lucide-react'
import AlertHistoryCard from './AlertHistoryCard'

export default function ResultPanel({
    vidId,
    liveEvents,
    streamFinished,
    setVidId,
    setFile,
    originalFile
}) {
    const eventsEndRef = useRef(null)

    useEffect(() => {
        eventsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [liveEvents])

    const isAlertActive = liveEvents.length > 0;

    return (
        <div className="flex flex-col lg:flex-row gap-6">

            {/* Left Column: Recorded Video Stream */}
            <div className="w-full lg:w-2/3 flex flex-col gap-4">
                <div className={`relative bg-slate-100 rounded-xl overflow-hidden aspect-video shadow-sm border transition-colors duration-500 ${isAlertActive ? 'border-red-500 shadow-sm shadow-red-200' : 'border-slate-200'}`}>

                    {/* Badge Overlay */}
                    <div className="absolute top-4 right-4 z-10 pointer-events-none">
                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider bg-white/90 backdrop-blur-sm text-slate-800 px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                            <span className={`w-2 h-2 rounded-full ${isAlertActive ? 'bg-red-500 animate-pulse' : 'bg-emerald-500'}`}></span>
                            Analysis Playing
                        </div>
                    </div>

                    {/* Actual HTTP Video Stream */}
                    <div className="w-full h-full flex items-center justify-center bg-black">
                        <img
                            src={`http://${window.location.hostname}:5001/stream_video/${vidId}`}
                            alt="AI Video Stream"
                            className="w-full h-full object-contain"
                        />
                    </div>
                </div>

                {streamFinished && (
                    <div className="flex justify-end mt-2 animate-in fade-in slide-in-from-bottom-2">
                        <button
                            className="btn btn-outline"
                            onClick={() => {
                                setVidId(null);
                                setFile(null);
                            }}
                        >
                            Analyze New Footage
                        </button>
                    </div>
                )}
            </div>

            {/* Right Column: Alert History */}
            <div className="w-full lg:w-1/3">
                <div className="card h-[500px] flex flex-col bg-white">
                    <div className="p-4 border-b border-slate-100 flex items-center gap-3 bg-slate-50/50">
                        {isAlertActive ? (
                            <>
                                <div className="p-2 bg-red-100 rounded-full">
                                    <AlertCircle className="text-red-600" size={20} />
                                </div>
                                <h2 className="text-lg font-bold text-slate-800 leading-none">Threat Detected</h2>
                            </>
                        ) : (
                            <>
                                <div className="p-2 bg-emerald-100 rounded-full">
                                    <ShieldCheck className="text-emerald-600" size={20} />
                                </div>
                                <h2 className="text-lg font-bold text-slate-800 leading-none">Store Secure</h2>
                            </>
                        )}
                    </div>

                    <div className="p-4 flex-1 overflow-y-auto bg-slate-50/30 space-y-4">
                        {!isAlertActive ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center gap-3">
                                <div className="p-4 bg-slate-50 rounded-full">
                                    <ShieldCheck size={32} className="text-emerald-200" />
                                </div>
                                <div>
                                    <p className="font-medium text-slate-600">No suspicious activities.</p>
                                    <p className="text-xs mt-1">Timeline events will appear here.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col gap-4">
                                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest pl-1">Alert History</h3>
                                {liveEvents.map((event, idx) => (
                                    <AlertHistoryCard key={idx} event={event} originalFile={originalFile} />
                                ))}
                                <div ref={eventsEndRef} />
                            </div>
                        )}
                    </div>
                </div>
            </div>

        </div>
    )
}
