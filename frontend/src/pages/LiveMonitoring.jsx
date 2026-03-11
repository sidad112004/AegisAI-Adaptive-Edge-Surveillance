import React, { useState, useEffect } from "react";
import { Card, CardContent } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Cctv, Activity, AlertTriangle, ShieldCheck, Wifi, Maximize, Play, Square } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const CAMERAS = [
    { id: 1, name: "Local Webcam (stream_camera/0)", status: "active", latency: "Live", isReal: true },
    { id: 2, name: "Retail Floor A", status: "offline", latency: "--", isReal: false },
    { id: 3, name: "Storage Room", status: "offline", latency: "--", isReal: false },
    { id: 4, name: "Checkout Line", status: "offline", latency: "--", isReal: false },
];

export default function LiveMonitoring() {
    const [cameras, setCameras] = useState(CAMERAS);
    const [monitoring, setMonitoring] = useState(true);

    const toggleMonitoring = async () => {
        const newStatus = !monitoring;
        setMonitoring(newStatus);

        // Notify the python backend to release the cv2 VideoCapture hardware safely
        if (!newStatus) {
            try {
                await fetch(`http://${window.location.hostname}:5001/stop_camera/0`, { method: "POST" });
            } catch (err) {
                console.error("Failed to stop camera stream gracefully", err);
            }
        }
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">Live Camera Monitoring</h1>
                    <p className="text-muted-foreground">Real-time CCTV grid with active AI threat overlays.</p>
                </div>

                <div className="flex gap-3">
                    <Button variant={monitoring ? "destructive" : "default"} onClick={toggleMonitoring}>
                        {monitoring ? <Square className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                        {monitoring ? "Stop Monitoring" : "Start Monitoring"}
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-4">
                {cameras.map((cam) => (
                    <Card key={cam.id} className={`overflow-hidden relative flex flex-col transition-all duration-300 ${cam.threat && monitoring ? 'ring-2 ring-destructive shadow-[0_0_15px_rgba(239,68,68,0.5)]' : ''}`}>

                        <div className="flex justify-between items-center p-3 border-b bg-card absolute top-0 left-0 right-0 z-10 bg-opacity-90 backdrop-blur-sm">
                            <div className="flex items-center gap-2">
                                <Cctv className="h-4 w-4 text-muted-foreground" />
                                <span className="font-semibold text-sm">{cam.name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant={cam.status === "active" && monitoring ? "success" : "secondary"} className="h-5 text-[10px]">
                                    {cam.status === "active" && monitoring ? "LIVE" : "OFFLINE"}
                                </Badge>
                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground px-2 py-0.5 rounded bg-muted/50">
                                    <Wifi className="h-3 w-3" /> {monitoring ? cam.latency : '--'}
                                </div>
                            </div>
                        </div>

                        <div className="aspect-video bg-black relative flex items-center justify-center w-full mt-12">
                            {!monitoring || cam.status === "offline" ? (
                                <div className="flex flex-col items-center gap-2 text-muted-foreground opacity-50">
                                    <Cctv className="h-10 w-10" />
                                    <span className="text-sm font-medium">Camera Offline</span>
                                </div>
                            ) : (
                                <>
                                    {cam.isReal ? (
                                        <img src={`http://${window.location.hostname}:5001/stream_camera/0`} className="w-full h-full object-cover" alt="Live Feed" />
                                    ) : (
                                        <img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1000" className="w-full h-full object-cover opacity-60 mix-blend-luminosity" alt="Feed" />
                                    )}

                                    <AnimatePresence>
                                        {cam.threat && (
                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.95 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={{ opacity: 0 }}
                                                className="absolute inset-x-12 inset-y-8 border-2 border-destructive rounded-lg flex items-start justify-end p-2"
                                            >
                                                <motion.div
                                                    animate={{ opacity: [1, 0.5, 1] }}
                                                    transition={{ duration: 1.5, repeat: Infinity }}
                                                    className="bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded shadow-lg flex items-center gap-1"
                                                >
                                                    <AlertTriangle className="h-3 w-3" />
                                                    Suspicious Activity (88%)
                                                </motion.div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </>
                            )}
                        </div>

                        <div className="absolute bottom-2 right-2 z-10">
                            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 bg-black/40 h-8 w-8 backdrop-blur-sm">
                                <Maximize className="h-4 w-4" />
                            </Button>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}
