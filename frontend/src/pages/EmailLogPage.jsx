import React, { useState, useEffect } from 'react'
import { Mail, RefreshCw, CheckCircle2, XCircle, Clock } from 'lucide-react'

export default function EmailLogPage() {
    const [logs, setLogs] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [lastRefresh, setLastRefresh] = useState(new Date())

    const fetchLogs = async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/email_logs`)
            if (!response.ok) {
                throw new Error("Failed to fetch email logs")
            }
            const data = await response.json()
            if (data.error) {
                throw new Error(data.error)
            }
            setLogs(data.logs || [])
            setLastRefresh(new Date())
        } catch (err) {
            setError(err.message || "An error occurred fetching logs.")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchLogs()
    }, [])

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500 h-full">
            <div className="flex justify-between items-center mb-2">
                <div className="flex gap-4 items-center">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-600 shadow-sm">
                        <Mail size={20} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-800">Email Dispatch Logs</h2>
                        <p className="text-sm text-slate-500 mt-0.5">History of automated alerts sent by the system.</p>
                    </div>
                </div>

                <button
                    onClick={fetchLogs}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm disabled:opacity-50"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    {loading ? "Refreshing..." : "Refresh Logs"}
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                    <h3 className="font-semibold text-slate-700">Dispatch History</h3>
                    <p className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock size={12} /> Last updated: {lastRefresh.toLocaleTimeString()}
                    </p>
                </div>

                <div className="flex-1 overflow-auto p-0">
                    {error ? (
                        <div className="p-8 text-center text-red-500">
                            <XCircle size={32} className="mx-auto mb-2 opacity-50" />
                            <p className="font-medium">Failed to load logs</p>
                            <p className="text-sm opacity-80 mt-1">{error}</p>
                        </div>
                    ) : loading && logs.length === 0 ? (
                        <div className="p-12 text-center text-slate-400">
                            <RefreshCw size={32} className="animate-spin mx-auto mb-3" />
                            <p>Loading email history...</p>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="p-16 text-center text-slate-400 flex flex-col items-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                                <Mail size={24} className="text-slate-300" />
                            </div>
                            <h3 className="text-lg font-medium text-slate-600 mb-1">No Emails Sent Yet</h3>
                            <p className="text-sm max-w-sm mx-auto">
                                When the system detects suspicious activity and dispatches an email, the record will appear here.
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50/80 sticky top-0 backdrop-blur-sm shadow-[0_1px_2px_rgba(0,0,0,0.02)] z-10">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Dispatch Time</th>
                                    <th className="px-6 py-4 font-semibold">Activity</th>
                                    <th className="px-6 py-4 font-semibold">Recipient</th>
                                    <th className="px-6 py-4 font-semibold">Source Video</th>
                                    <th className="px-6 py-4 font-semibold text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {logs.map((log, index) => (
                                    <tr key={index} className="hover:bg-slate-50/50 transition-colors group">
                                        <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                                            {log.DispatchTime}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                                <span className="font-medium text-slate-800">{log.Activity}</span>
                                                <span className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                                    {(parseFloat(log.Confidence) || 0).toFixed(1)}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-600">
                                            <div className="flex items-center gap-2">
                                                <Mail size={14} className="opacity-40" />
                                                {log.Recipient}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 truncate max-w-[200px]" title={log.VideoName}>
                                            {log.VideoName}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            {log.Status === "Success" ? (
                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                    <CheckCircle2 size={12} />
                                                    Sent
                                                </div>
                                            ) : (
                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-100" title={log.Error}>
                                                    <XCircle size={12} />
                                                    Failed
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}
