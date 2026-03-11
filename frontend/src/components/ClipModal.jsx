import React, { useEffect, useRef, useState } from 'react';
import { X, AlertTriangle, ShieldAlert } from 'lucide-react';

export default function ClipModal({ isOpen, onClose, event, videoUrl, clipStart }) {
    const videoRef = useRef(null);
    const [isPlaying, setIsPlaying] = useState(false);

    // Parse timestamp (HH:MM:SS) to seconds
    const parseTimeToSeconds = (timeStr) => {
        if (!timeStr) return 0;
        const parts = timeStr.split(':').map(Number);
        if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
        if (parts.length === 2) return parts[0] * 60 + parts[1];
        return 0;
    };

    const targetStartTime = Math.max(0, parseTimeToSeconds(event?.timestamp) - 1);

    useEffect(() => {
        if (!isOpen || !videoRef.current) return;

        const video = videoRef.current;

        const handleLoadedMetadata = () => {
            video.currentTime = targetStartTime;
        };

        const handleTimeUpdate = () => {
            // Stop exactly 5 seconds after clipStart
            if (video.currentTime >= targetStartTime + 5) {
                video.pause();
                video.currentTime = targetStartTime; // Reset to loop/replay
                setIsPlaying(false);
            }
        };

        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);

        video.addEventListener('loadedmetadata', handleLoadedMetadata);
        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('play', handlePlay);
        video.addEventListener('pause', handlePause);

        // Auto-play when opened
        // Some browsers require interaction, so we catch promise rejections securely
        video.currentTime = targetStartTime;
        video.play().catch(e => console.log("Auto-play prevented by browser policy", e));

        return () => {
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('play', handlePlay);
            video.removeEventListener('pause', handlePause);
        };
    }, [isOpen, targetStartTime, videoUrl]);

    if (!isOpen || !event) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col animate-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <div className="flex items-center gap-3">
                        <div className="bg-red-100 p-2 rounded-lg text-red-600">
                            <ShieldAlert size={20} />
                        </div>
                        <div>
                            <h3 className="font-bold text-slate-800 leading-none">Suspicious Event Review</h3>
                            <p className="text-xs text-slate-500 font-medium mt-1">Reviewing 5-second contextual clip</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-700 hover:bg-slate-200 p-2 rounded-full transition-colors"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Video Container */}
                <div className="w-full bg-black aspect-video relative flex items-center justify-center">
                    {videoUrl ? (
                        <video
                            ref={videoRef}
                            src={videoUrl}
                            className="w-full h-full object-contain"
                            controls
                            controlsList="nodownload noplaybackrate"
                            disablePictureInPicture
                        />
                    ) : (
                        <div className="text-white flex flex-col items-center gap-3">
                            <AlertTriangle size={32} className="text-slate-600" />
                            <p className="text-slate-400">Media source unavailable.</p>
                        </div>
                    )}

                    {/* Temporary Overlay badge recording time */}
                    <div className="absolute top-4 left-4 pointer-events-none bg-red-600 text-white text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded">
                        -1s Context + 4s Event
                    </div>
                </div>

                {/* Metadata Footer */}
                <div className="px-6 py-4 bg-white flex items-center justify-between gap-4">
                    <div>
                        <div className="badge badge-danger mb-1">
                            Suspicious
                        </div>
                        <p className="text-sm font-semibold text-slate-700">Timestamp: {event.timestamp}</p>
                    </div>

                    <div className="text-right">
                        <p className="text-2xl font-bold text-slate-800 leading-none">{event.confidence}%</p>
                        <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-1">AI Confidence</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
