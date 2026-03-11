import React, { useState, useEffect } from 'react'
import { AlertTriangle, Clock, Activity, Loader2, Download, Play, X, ThumbsUp, ThumbsDown, CheckCircle } from 'lucide-react'

export default function SuspiciousActivityPage() {
    const [logs, setLogs] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [lastRefresh, setLastRefresh] = useState(new Date())

    // Modal State
    const [selectedVideo, setSelectedVideo] = useState(null)

    // HITL State
    const [reviewClips, setReviewClips] = useState([])
    const [loadingReview, setLoadingReview] = useState(false)
    const [submittingClip, setSubmittingClip] = useState(null)
    const [feedbackData, setFeedbackData] = useState({})

    const CATEGORIES = [
        "Abuse", "Arrest", "Arson", "Assault", "Burglary", "Explosion",
        "Fighting", "NormalVideos", "RoadAccidents", "Robbery", "Shooting",
        "Shoplifting", "Stealing", "Vandalism"
    ]

    const fetchReviewClips = async () => {
        setLoadingReview(true)
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/review_clips`)
            if (response.ok) {
                const data = await response.json()
                setReviewClips(data.clips || [])
            }
        } catch (err) {
            console.error("Failed to fetch review clips", err)
        } finally {
            setLoadingReview(false)
        }
    }

    const fetchLogs = async () => {
        setLoading(true)
        setError(null)
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/suspicious_logs`)
            if (!response.ok) {
                throw new Error("Failed to fetch suspicious logs")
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
        fetchReviewClips()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const submitFeedback = async (clipName) => {
        const fb = feedbackData[clipName]
        if (!fb || fb.is_suspicious === null) return;

        setSubmittingClip(clipName)
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/submit_feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clip_name: clipName,
                    is_suspicious: fb.is_suspicious,
                    category: fb.is_suspicious ? fb.category : null
                })
            })
            if (response.ok) {
                setReviewClips(prev => prev.filter(c => c !== clipName))
            } else {
                alert("Failed to submit feedback.")
            }
        } catch (err) {
            alert("Error submitting connection.")
        } finally {
            setSubmittingClip(null)
        }
    }

    const updateFeedback = (clipName, key, value) => {
        setFeedbackData(prev => ({
            ...prev,
            [clipName]: { ...(prev[clipName] || { is_suspicious: null, category: '' }), [key]: value }
        }))
    }

    const openVideo = (clipPath) => {
        if (!clipPath) return;
        const videoUrl = `http://${window.location.hostname}:5001/${clipPath}`;
        setSelectedVideo(videoUrl);
    }

    const closeVideo = () => {
        setSelectedVideo(null);
    }

    return (
        <div className="flex flex-col h-full animate-in fade-in duration-500 gap-6">

            {/* HITL Review Section */}
            {reviewClips.length > 0 && (
                <div className="card flex flex-col border border-orange-200 shadow-sm overflow-hidden bg-orange-50/30 shrink-0">
                    <div className="p-4 border-b border-orange-100 flex items-center justify-between bg-white z-10">
                        <div className="flex items-center gap-2">
                            <span className="relative flex h-3 w-3 mr-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span>
                            </span>
                            <h2 className="text-lg font-bold text-slate-800">Pending Human Review ({reviewClips.length})</h2>
                        </div>
                        <p className="text-xs text-slate-500 hidden sm:block">Uncertain ML predictions routing to Human-in-the-Loop for incremental learning.</p>
                    </div>
                    <div className="p-5 flex gap-5 overflow-x-auto pb-6 custom-scrollbar">
                        {reviewClips.map(clip => {
                            const fb = feedbackData[clip] || { is_suspicious: null, category: '' }
                            return (
                                <div key={clip} className="min-w-[320px] max-w-[320px] bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm flex flex-col transition-transform hover:-translate-y-1 hover:shadow-md duration-300">
                                    <div className="aspect-video bg-slate-900 border-b border-slate-100 relative flex items-center justify-center group">
                                        <button
                                            onClick={() => openVideo(`review_clips_static/${clip}`)}
                                            className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                                        >
                                            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white border border-white/50">
                                                <Play size={24} fill="currentColor" className="ml-1" />
                                            </div>
                                        </button>
                                        <video src={`http://${window.location.hostname}:5001/review_clips_static/${clip}`} className="w-full h-full object-cover opacity-80" />
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col gap-3">
                                        <div className="text-xs font-mono text-slate-400 break-all border-b border-dashed border-slate-100 pb-2 truncate" title={clip}>{clip}</div>

                                        <div className="text-sm font-medium text-slate-700 mt-1">Is this truly suspicious?</div>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => updateFeedback(clip, 'is_suspicious', true)}
                                                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${fb.is_suspicious === true ? 'bg-rose-50 border-rose-200 text-rose-600 shadow-inner' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                                            >
                                                <ThumbsUp size={16} /> Yes
                                            </button>
                                            <button
                                                onClick={() => updateFeedback(clip, 'is_suspicious', false)}
                                                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${fb.is_suspicious === false ? 'bg-blue-50 border-blue-200 text-blue-600 shadow-inner' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                                            >
                                                <ThumbsDown size={16} /> No
                                            </button>
                                        </div>

                                        {fb.is_suspicious === true && (
                                            <div className="mt-1 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <select
                                                    className="w-full text-sm font-medium border border-slate-200 rounded-lg p-2.5 bg-slate-50 text-slate-700 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                                                    value={fb.category}
                                                    onChange={(e) => updateFeedback(clip, 'category', e.target.value)}
                                                >
                                                    <option value="" disabled>Select Label...</option>
                                                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                </select>
                                            </div>
                                        )}

                                        <button
                                            onClick={() => submitFeedback(clip)}
                                            disabled={fb.is_suspicious === null || submittingClip === clip || (fb.is_suspicious === true && !fb.category)}
                                            className="mt-4 w-full py-2.5 bg-slate-900 text-white rounded-lg text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
                                        >
                                            {submittingClip === clip ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                                            Submit Decision
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Historical Logs Section */}
            <div className="card flex-1 flex flex-col border border-slate-200 shadow-sm overflow-hidden bg-white">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white z-10 shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-rose-50 rounded-lg text-rose-500 border border-rose-100">
                            <AlertTriangle size={24} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-slate-800">Suspicious Activity Logs</h2>
                            <p className="text-sm text-slate-500 mt-0.5">Historical record of all AI-detected threat anomalies.</p>
                        </div>
                    </div>

                    <button
                        onClick={() => { fetchLogs(); fetchReviewClips(); }}
                        disabled={loading}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-sm disabled:opacity-50"
                    >
                        {loading ? <Loader2 size={16} className="animate-spin" /> : <Clock size={16} />}
                        <span className="font-medium">Refresh</span>
                    </button>
                </div>

                <div className="px-6 py-3 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center text-xs text-slate-500 font-medium">
                    <p>Total Events: {logs.length}</p>
                    <p className="flex items-center gap-1">
                        <Clock size={12} /> Last updated: {lastRefresh.toLocaleTimeString()}
                    </p>
                </div>

                <div className="flex-1 overflow-auto p-0">
                    {error ? (
                        <div className="p-8 text-center text-red-500">
                            <AlertTriangle size={32} className="mx-auto mb-3 opacity-50" />
                            <p className="font-medium">{error}</p>
                        </div>
                    ) : loading && logs.length === 0 ? (
                        <div className="p-12 flex flex-col items-center justify-center text-slate-400">
                            <Loader2 size={32} className="animate-spin mb-4 text-rose-400" />
                            <p>Loading suspicious event records...</p>
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="p-16 flex flex-col items-center justify-center text-center">
                            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                                <Activity size={28} className="text-slate-300" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700 mb-1">No Suspicious Activity</h3>
                            <p className="text-slate-500 max-w-sm">
                                The system has not detected any anomalies yet. Events will appear here once recorded.
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead className="sticky top-0 bg-white shadow-sm z-10">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Timestamp</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Activity</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Confidence</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {logs.map((log, index) => {
                                    const confValue = parseFloat(log.Confidence);
                                    let confColor = 'text-amber-600 bg-amber-50 border-amber-200';
                                    if (confValue > 85) confColor = 'text-rose-600 bg-rose-50 border-rose-200';
                                    else if (confValue < 50) confColor = 'text-blue-600 bg-blue-50 border-blue-200';

                                    const videoUrl = log.ClipPath ? `http://${window.location.hostname}:5001/${log.ClipPath}` : null;

                                    return (
                                        <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="font-medium text-slate-800">{log.Timestamp}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="font-semibold text-slate-700">
                                                    {log.Activity && log.Activity.includes("HITL Verified") ? log.Activity : "Suspicious"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${confColor}`}>
                                                    {confValue.toFixed(2)}%
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right">
                                                <div className="flex justify-end gap-2">
                                                    {videoUrl ? (
                                                        <>
                                                            <button
                                                                onClick={() => openVideo(log.ClipPath)}
                                                                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-100"
                                                                title="Play Video Clip"
                                                            >
                                                                <Play size={18} fill="currentColor" />
                                                            </button>
                                                            <a
                                                                href={videoUrl}
                                                                download={log.ClipPath.split('/').pop()}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-transparent hover:border-blue-100"
                                                                title="Download Clip"
                                                            >
                                                                <Download size={18} />
                                                            </a>
                                                        </>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 italic">No Clip</span>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* Video Player Modal */}
            {selectedVideo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2">
                                <Play size={16} className="text-rose-500" />
                                Suspicious Event Playback
                            </h3>
                            <button
                                onClick={closeVideo}
                                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="bg-black aspect-video relative flex items-center justify-center">
                            <video
                                src={selectedVideo}
                                controls
                                autoPlay
                                className="w-full h-full object-contain"
                            >
                                Your browser does not support the video tag.
                            </video>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
