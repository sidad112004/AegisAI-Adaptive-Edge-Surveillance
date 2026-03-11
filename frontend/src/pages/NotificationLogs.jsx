import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { MailWarning, RefreshCcw, CheckCircle2, XCircle, Search, Filter, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");

    const fetchLogs = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/email_logs`);
            if (!response.ok) throw new Error("Failed to fetch email logs");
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

    const filteredLogs = logs.filter(log =>
        (log.Activity || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.Recipient || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.Timestamp || "").includes(searchTerm)
    );

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full pb-10">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">Alert Notification Logs</h1>
                    <p className="text-muted-foreground">Audit trail for automated email dispatches.</p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search recipients, threats..."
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
                        <XCircle className="h-12 w-12 mb-4 opacity-80" />
                        <h3 className="text-lg font-bold">Failed to load logs</h3>
                        <p className="text-sm font-medium mt-1">{error}</p>
                    </div>
                ) : loading && logs.length === 0 ? (
                    <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
                        <RefreshCcw className="h-8 w-8 animate-spin mb-4" />
                        <p>Syncing notification database...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="p-16 flex flex-col items-center justify-center text-center text-muted-foreground">
                        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4">
                            <MailWarning className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                        <h3 className="text-lg font-bold text-foreground">No Logs Found</h3>
                        <p className="text-sm max-w-sm mt-1">No email dispatches match your filters or none have been sent.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                            <thead className="bg-muted/50 text-muted-foreground sticky top-0">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Dispatch Time</th>
                                    <th className="px-6 py-4 font-semibold">Threat Type</th>
                                    <th className="px-6 py-4 font-semibold">Confidence</th>
                                    <th className="px-6 py-4 font-semibold">Recipient</th>
                                    <th className="px-6 py-4 font-semibold">Video Source</th>
                                    <th className="px-6 py-4 font-semibold text-right">Delivery Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                <AnimatePresence>
                                    {filteredLogs.map((log, index) => {
                                        const confValue = parseFloat(log.Confidence) || 0;
                                        const isSuccess = log.Status === "Success";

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
                                                        <span className="font-mono text-foreground">{log.DispatchTime || log.Timestamp}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="w-2 h-2 rounded-full bg-destructive"></span>
                                                        <span className="font-medium text-foreground">{log.Activity}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-muted-foreground font-mono">{confValue.toFixed(1)}%</span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="font-medium">{log.Recipient}</span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-muted-foreground truncate max-w-[200px] block" title={log.VideoName || log.ClipPath}>
                                                        {log.VideoName || log.ClipPath || "Unknown"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Badge variant={isSuccess ? "success" : "destructive"}>
                                                        {isSuccess ? <CheckCircle2 className="mr-1 w-3 h-3" /> : <XCircle className="mr-1 w-3 h-3" />}
                                                        {isSuccess ? "Delivered" : "Failed"}
                                                    </Badge>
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
        </div>
    );
}
