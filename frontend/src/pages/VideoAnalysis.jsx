import React, { useState, useRef, useEffect } from 'react';
import { useVideoStream } from '../context/VideoStreamContext';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { UploadCloud, FileVideo, Activity, ShieldAlert, ChevronRight, Loader2, Download, Play, RefreshCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function VideoAnalysis() {
    const { file, setFile, vidId, setVidId, liveEvents, setLiveEvents, streamFinished, setStreamFinished } = useVideoStream();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [dragActive, setDragActive] = useState(false);

    const fileInputRef = useRef(null);

    // Setup Server-Sent Events (SSE) connection once a vid_id is generated
    useEffect(() => {
        if (!vidId || streamFinished) return;

        const eventSource = new EventSource(`http://${window.location.hostname}:5001/stream_results/${vidId}`);

        eventSource.onmessage = (e) => {
            const data = JSON.parse(e.data);
            if (data.status === 'finished') {
                setStreamFinished(true);
                eventSource.close();
            } else if (data.error) {
                setError(data.error);
                eventSource.close();
            } else if (data.event) {
                setLiveEvents((prev) => [...prev, data.event]);
            }
        };

        eventSource.onerror = () => {
            console.error("SSE connection lost.");
            eventSource.close();
        };

        return () => eventSource.close();
    }, [vidId, streamFinished, setLiveEvents, setStreamFinished]);

    // Drag-and-drop handlers
    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
        else if (e.type === "dragleave") setDragActive(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileChange(e.dataTransfer.files[0]);
        }
    };

    const handleFileChange = (selectedFile) => {
        if (selectedFile && selectedFile.type.startsWith('video/')) {
            setFile(selectedFile);
            setError(null);
        } else {
            setError("Please select a valid video file.");
        }
    };

    const handleAnalyze = async () => {
        if (!file) return;
        setLoading(true);
        setError(null);
        setVidId(null);
        setLiveEvents([]);
        setStreamFinished(false);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch(`http://${window.location.hostname}:5001/upload`, {
                method: 'POST',
                body: formData,
            });

            if (!response.ok) throw new Error("Failed to upload video");

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            setVidId(data.vid_id);
        } catch (err) {
            setError(err.message || "An error occurred during API fetch.");
        } finally {
            setLoading(false);
        }
    };

    const resetAnalysis = () => {
        setVidId(null);
        setFile(null);
        setLiveEvents([]);
        setStreamFinished(false);
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Video Threat Analysis</h1>
                <p className="text-muted-foreground">Upload and scan pre-recorded security footage for anomalous behaviors.</p>
            </div>

            {!vidId ? (
                // Upload Zone
                <Card className="max-w-3xl mx-auto w-full mt-8 border-dashed border-2">
                    <CardContent className="p-12 flex flex-col items-center justify-center text-center">
                        <div
                            className={`w-full h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 bg-muted/10'} ${loading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}
                            onDragEnter={handleDrag}
                            onDragLeave={handleDrag}
                            onDragOver={handleDrag}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="video/*"
                                onChange={(e) => handleFileChange(e.target.files[0])}
                                disabled={loading}
                            />

                            {file ? (
                                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4">
                                    <div className="h-16 w-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                        <FileVideo className="h-8 w-8" />
                                    </div>
                                    <div>
                                        <p className="text-lg font-semibold">{file.name}</p>
                                        <p className="text-sm text-muted-foreground">Ready for AI processing</p>
                                    </div>
                                    <Button
                                        className="mt-4"
                                        onClick={(e) => { e.stopPropagation(); handleAnalyze(); }}
                                        disabled={loading}
                                    >
                                        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing Video...</> : <><Activity className="mr-2 h-4 w-4" /> Start Analysis</>}
                                    </Button>
                                </motion.div>
                            ) : (
                                <div className="flex flex-col items-center gap-4 text-muted-foreground">
                                    <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                                        <UploadCloud className="h-8 w-8" />
                                    </div>
                                    <div>
                                        <p className="text-lg font-medium text-foreground">Drag & Drop Footage</p>
                                        <p className="text-sm">MP4, WebM formats supported</p>
                                    </div>
                                    <Button variant="secondary" className="mt-2">Browse Files</Button>
                                </div>
                            )}
                        </div>

                        {error && (
                            <div className="mt-6 w-full p-4 rounded-lg bg-destructive/10 text-destructive text-sm flex items-center gap-2 text-left">
                                <ShieldAlert h-4 w-4 /> {error}
                            </div>
                        )}
                    </CardContent>
                </Card>
            ) : (
                // Analysis View (Split Screen)
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[700px]">
                    {/* Left: Video Player */}
                    <Card className="lg:col-span-2 flex flex-col overflow-hidden bg-black/95">
                        <div className="p-4 bg-card border-b flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <FileVideo className="h-5 w-5 text-muted-foreground" />
                                <span className="font-medium text-sm truncate max-w-[300px] text-foreground">{file?.name}</span>
                                {!streamFinished && (
                                    <Badge variant="warning" className="animate-pulse">Analyzing</Badge>
                                )}
                                {streamFinished && (
                                    <Badge variant="success">Analysis Complete</Badge>
                                )}
                            </div>
                            <Button variant="ghost" size="sm" onClick={resetAnalysis}>
                                <RefreshCcw className="h-4 w-4 mr-2" /> New Upload
                            </Button>
                        </div>
                        <div className="flex-1 relative flex items-center justify-center w-full h-full min-h-[400px]">
                            {/* Live MJPEG Stream from Backend */}
                            <img
                                src={`http://${window.location.hostname}:5001/stream_video/${vidId}`}
                                alt="Video Analysis Stream"
                                className="max-w-full max-h-full object-contain"
                                onError={(e) => e.target.style.display = 'none'}
                            />
                        </div>
                    </Card>

                    {/* Right: Results Panel */}
                    <Card className="flex flex-col h-full hidden lg:flex">
                        <div className="p-4 border-b bg-muted/30">
                            <h3 className="font-semibold flex items-center gap-2">
                                <Activity className="h-4 w-4 text-primary" /> Detection Log
                            </h3>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
                            <AnimatePresence>
                                {liveEvents.length === 0 ? (
                                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center text-muted-foreground text-center p-6">
                                        <ShieldAlert className="h-12 w-12 mb-4 opacity-20" />
                                        <p className="text-sm">Scanning frames...</p>
                                        <p className="text-xs mt-1 opacity-70">Anomalies will appear here in real-time.</p>
                                    </motion.div>
                                ) : (
                                    liveEvents.map((event, idx) => (
                                        <motion.div
                                            key={idx}
                                            initial={{ opacity: 0, x: 20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            className="p-3 rounded-lg border bg-card shadow-sm flex flex-col gap-2"
                                        >
                                            <div className="flex justify-between items-start">
                                                <Badge variant="destructive">{event.activity}</Badge>
                                                <span className="text-xs text-muted-foreground font-mono">{event.timestamp}</span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                <div className="h-1.5 flex-1 bg-muted rounded-full overflow-hidden">
                                                    <div className="h-full bg-destructive" style={{ width: `${event.confidence}%` }} />
                                                </div>
                                                <span className="text-xs font-bold text-destructive">{event.confidence}%</span>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </AnimatePresence>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
