import React, { useState, useEffect } from 'react'
import { Play, Download, Loader2 } from 'lucide-react'
import ClipModal from './ClipModal'

export default function AlertHistoryCard({ event, originalFile }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [videoUrl, setVideoUrl] = useState(null);

    // Create an object URL from the original file precisely when needed
    useEffect(() => {
        if (originalFile && !videoUrl) {
            const url = URL.createObjectURL(originalFile);
            setVideoUrl(url);
        }
        // Cleanup on unmount or file change
        return () => {
            if (videoUrl) {
                // To avoid leaking memory during navigation
                // Actually, due to React strict mode, be careful revoking too early if it's the same file
            }
        };
    }, [originalFile]);

    // Parse HH:MM:SS to seconds helper
    const parseTimeToSeconds = (timeStr) => {
        if (!timeStr) return 0;
        const parts = timeStr.split(':').map(Number);
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return 0;
    };

    const handlePlay = () => {
        if (originalFile) {
            setIsModalOpen(true);
        } else {
            alert("This is a live CCTV mock. No recorded file is available to clip.");
        }
    };

    const handleDownload = async () => {
        if (!originalFile) {
            alert("No source video available to clip from.");
            return;
        }

        setIsDownloading(true);

        try {
            const targetStartTime = Math.max(0, parseTimeToSeconds(event.timestamp) - 1);

            // Strictly Frontend Client-Side Clipping using MediaRecorder
            const videoElement = document.createElement('video');
            videoElement.src = videoUrl;
            videoElement.crossOrigin = 'anonymous';
            videoElement.muted = true; // Must be muted for auto-play capturing in some browsers

            await new Promise((resolve) => {
                videoElement.onloadedmetadata = resolve;
            });

            videoElement.currentTime = targetStartTime;

            // Wait for seeking to finish
            await new Promise((resolve) => {
                videoElement.onseeked = resolve;
            });

            // Fallback for browsers without captureStream (Safari)
            if (!videoElement.captureStream && !videoElement.mozCaptureStream) {
                throw new Error("Your browser does not support frontend video stream capturing. Try Chrome or Firefox.");
            }

            const stream = videoElement.captureStream ? videoElement.captureStream() : videoElement.mozCaptureStream();

            // Prefer mp4/webm depending on browser support
            const options = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                ? { mimeType: 'video/webm;codecs=vp9' }
                : { mimeType: 'video/webm' };

            const mediaRecorder = new MediaRecorder(stream, options);
            const chunks = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) {
                    chunks.push(e.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = downloadUrl;
                // Filename Format: suspicious_<activity>_<timestamp>.webm
                const safeTime = event.timestamp.replace(/:/g, '-');
                const safeActivity = event.activity.replace(/\s+/g, '_').toLowerCase();
                a.download = `suspicious_${safeActivity}_${safeTime}.webm`;
                document.body.appendChild(a);
                a.click();

                // Cleanup
                setTimeout(() => {
                    document.body.removeChild(a);
                    URL.revokeObjectURL(downloadUrl);
                    setIsDownloading(false);
                }, 100);
            };

            // Start recording 5 seconds precisely
            mediaRecorder.start();
            videoElement.play();

            setTimeout(() => {
                mediaRecorder.stop();
                videoElement.pause();
            }, 5000); // 5 seconds constraint

        } catch (error) {
            console.error("Clipping error:", error);
            alert("Could not generate clip: " + error.message);
            setIsDownloading(false);
        }
    };

    return (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col gap-3 group relative">

            {/* Download Overlay Block */}
            {isDownloading && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] z-10 rounded-xl flex flex-col items-center justify-center gap-2">
                    <Loader2 size={24} className="text-blue-600 animate-spin" />
                    <p className="text-xs font-bold text-slate-700">Rendering 5-sec Clip...</p>
                </div>
            )}

            <div className="flex justify-between items-start">
                <div>
                    <div className="badge badge-danger mb-2">
                        Suspicious
                    </div>
                    <p className="text-xs text-slate-500 font-medium tracking-wide">⏱️ {event.timestamp}</p>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-bold text-slate-800 font-mono tracking-tighter">{event.confidence}%</p>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Confidence</p>
                </div>
            </div>

            {/* Progress Bar Equivalent */}
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                    className="bg-red-500 h-full rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${event.confidence}%` }}
                ></div>
            </div>

            {/* Functional Clip Actions */}
            <div className="flex items-center gap-3 mt-2 pt-3 border-t border-slate-100">

                {/* Visual Thumbnail Stand-in */}
                <div className="h-10 w-16 bg-slate-100 rounded-lg overflow-hidden relative flex flex-col items-center justify-center shrink-0 border border-slate-200 shadow-inner">
                    <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNjYmQ1ZTEiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cmVjdCB4PSIyIiB5PSIyIiB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHJ4PSIyLjE4IiByeT0iMi4xOCI+PC9yZWN0PjxsaW5lIHgxPSI3IiB5MT0iMiIgeDI9IjciIHkyPSIyMiI+PC9saW5lPjxsaW5lIHgxPSIxNyIgeTE9IjIiIHgyPSIxNyIgeTI9IjIyIj48L2xpbmU+PGxpbmUgeDE9IjIiIHkxPSIxMiIgeDI9IjIyIiB5Mj0iMTIiPjwvbGluZT48bGluZSB4MT0iMiIgeTE9IjciIHgyPSI3IiB5Mj0iNyI+PC9saW5lPjxsaW5lIHgxPSIyIiB5MT0iMTciIHgyPSI3IiB5Mj0iMTciPjwvbGluZT48bGluZSB4MT0iMTciIHkxPSIxNyIgeDI9IjIyIiB5Mj0iMTciPjwvbGluZT48bGluZSB4MT0iMTciIHkxPSI3IiB4Mj0iMjIiIHkyPSI3Ij48L2xpbmU+PC9zdmc+')] bg-center bg-no-repeat opacity-40"></div>
                    <span className="text-[9px] font-bold text-slate-500 z-10 bg-white/60 px-1 rounded shadow-sm">5 sec</span>
                </div>

                <div className="flex-1 flex gap-2">
                    <button
                        onClick={handlePlay}
                        disabled={!originalFile}
                        className="flex-1 flex items-center justify-center gap-1.5 p-2 text-xs font-semibold text-slate-600 bg-slate-50 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 shadow-sm rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!originalFile ? "Available in Recorded mode only" : "Play 5s contextual clip"}
                    >
                        <Play size={14} className={originalFile ? "text-blue-500" : ""} /> Play Review
                    </button>
                    <button
                        onClick={handleDownload}
                        disabled={!originalFile || isDownloading}
                        className="p-2 text-slate-600 bg-slate-50 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 shadow-sm rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[36px]"
                        title={!originalFile ? "Available in Recorded mode only" : "Extract & Download Mp4"}
                    >
                        {isDownloading ? <Loader2 size={16} className="animate-spin text-blue-500" /> : <Download size={16} />}
                    </button>
                </div>
            </div>

            {/* Modal Injection */}
            <ClipModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                event={event}
                videoUrl={videoUrl}
            />
        </div>
    )
}
