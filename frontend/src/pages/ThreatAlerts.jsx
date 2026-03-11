import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ShieldAlert, Download, Play, X, Clock, RefreshCcw, Search, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ThreatAlerts() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchLogs = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/suspicious_logs`);
            if (!response.ok) throw new Error("Failed to fetch logs");
            const data = await response.json();
            if (data.error) throw new Error(data.error);
            setLogs(data.logs || []);
        } catch (err) {
            setError(err.message || "An error occurred fetching logs.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs();
    }, []);

    const openVideo = (clipPath) => {
        if (!clipPath) return;
        const videoUrl = `http://${window.location.hostname}:5001/${clipPath}`;
        setSelectedVideo(videoUrl);
    };

    const filteredLogs = logs.filter(log =>
        log.Activity.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.Timestamp.includes(searchTerm)
    );

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">Threat Alert Center</h1>
                    <p className="text-muted-foreground">Comprehensive timeline of detected security anomalies.</p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search alerts..."
                            className="pl-8 bg-card"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" size="icon">
                        <Filter className="h-4 w-4" />
                    </Button>
                    <Button variant="default" onClick={fetchLogs} disabled={loading}>
                        <RefreshCcw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                </div>
            </div>

            <Card className="flex-1 flex flex-col min-h-[500px]">
                {error ? (
                    <div className="p-12 text-center text-destructive flex flex-col items-center">
                        <ShieldAlert className="h-12 w-12 mb-4 opacity-80" />
                        <h3 className="text-lg font-bold">Failed to load logs</h3>
                        <p className="text-sm font-medium mt-1">{error}</p>
                    </div>
                ) : loading && logs.length === 0 ? (
                    <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
                        <RefreshCcw className="h-8 w-8 animate-spin mb-4" />
                        <p>Syncing alert database...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="p-16 flex flex-col items-center justify-center text-center text-muted-foreground">
                        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                            <ShieldAlert className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">No Threats Found</h3>
                        <p className="text-sm max-w-sm mt-1">No alerts match your current filters or none have been recorded yet.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead className="bg-muted/50 text-muted-foreground sticky top-0">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Timestamp</th>
                                    <th className="px-6 py-4 font-semibold">Threat Classification</th>
                                    <th className="px-6 py-4 font-semibold">Confidence Score</th>
                                    <th className="px-6 py-4 font-semibold text-right">Evidence</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                <AnimatePresence>
                                    {filteredLogs.map((log, index) => {
                                        const confValue = parseFloat(log.Confidence);
                                        const isHighRisk = confValue > 85;
                                        const isLowRisk = confValue < 50;

                                        return (
                                            <motion.tr
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: index * 0.05 }}
                                                key={index}
                                                className="hover:bg-muted/30 transition-colors"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2 text-muted-foreground">
                                                        <Clock className="h-4 w-4" />
                                                        <span className="font-mono text-foreground">{log.Timestamp}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="font-medium text-foreground">
                                                        {log.Activity && log.Activity.includes("HITL Verified") ? log.Activity : log.Activity}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <Badge variant={isHighRisk ? "destructive" : isLowRisk ? "secondary" : "warning"}>
                                                        {confValue.toFixed(1)}% Acc.
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {log.ClipPath ? (
                                                        <div className="flex justify-end gap-2">
                                                            <Button variant="ghost" size="icon" onClick={() => openVideo(log.ClipPath)} className="h-8 w-8 text-primary hover:text-primary hover:bg-primary/10">
                                                                <Play className="h-4 w-4" />
                                                            </Button>
                                                            <a href={`http://${window.location.hostname}:5001/${log.ClipPath}`} download target="_blank" rel="noopener noreferrer">
                                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-foreground hover:bg-muted">
                                                                    <Download className="h-4 w-4" />
                                                                </Button>
                                                            </a>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted-foreground italic text-xs">No clip</span>
                                                    )}
                                                </td>
                                            </motion.tr>
                                        );
                                    })}
                                </AnimatePresence>
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            {selectedVideo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
                    <div className="bg-card border rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 className="font-bold flex items-center gap-2">
                                <Play className="h-4 w-4 text-primary" />
                                Evidence Playback
                            </h3>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedVideo(null)} className="h-8 w-8">
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="bg-black aspect-video relative flex items-center justify-center">
                            <video src={selectedVideo} controls autoPlay className="w-full h-full object-contain" />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
