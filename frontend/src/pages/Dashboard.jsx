import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/Card";
import { ShieldAlert, Video, Users, CheckCircle, Activity, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
    const [stats, setStats] = useState({
        totalAlerts: 0,
        liveCameras: 0,
        threatAccuracy: 0.0,
        pendingReviews: 0,
        recentThreats: []
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch(`http://${window.location.hostname}:5001/dashboard_stats`);
                if (!res.ok) throw new Error("Failed to fetch dashboard stats API");
                const data = await res.json();
                setStats(data.stats);
                setError(null);
            } catch (err) {
                console.error("Dashboard Stats Fetch Error:", err);
                setError("Failed to load real-time analytics.");
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
        // Optional: Poll every 10 seconds for real-time updates
        const interval = setInterval(fetchStats, 10000);
        return () => clearInterval(interval);
    }, []);
    if (loading) {
        return (
            <div className="flex h-[80vh] w-full items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
                <p className="text-muted-foreground">Monitor your commercial environment in real-time.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Total Alerts Today</CardTitle>
                            <ShieldAlert className="h-4 w-4 text-destructive" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.totalAlerts}</div>
                            <p className="text-xs text-muted-foreground">Recorded anomalies</p>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Live Cameras</CardTitle>
                            <Video className="h-4 w-4 text-primary" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.liveCameras}</div>
                            <p className="text-xs text-muted-foreground text-success flex items-center gap-1">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                                </span>
                                All Systems Operational
                            </p>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Threat Accuracy</CardTitle>
                            <CheckCircle className="h-4 w-4 text-success" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.threatAccuracy}%</div>
                            <p className="text-xs text-muted-foreground">Average prediction confidence</p>
                        </CardContent>
                    </Card>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
                            <Users className="h-4 w-4 text-warning" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.pendingReviews}</div>
                            <p className="text-xs text-muted-foreground text-warning">Requires human validation</p>
                        </CardContent>
                    </Card>
                </motion.div>
            </div>

            <div className="grid gap-4">
                <Card className="flex flex-col">
                    <CardHeader>
                        <CardTitle>Recent Threats</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 flex flex-col gap-4">
                        {stats.recentThreats.length > 0 ? (
                            stats.recentThreats.map((alert) => (
                                <div key={alert.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-full bg-destructive/10 flex items-center justify-center">
                                            <Activity className="h-4 w-4 text-destructive" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold">{alert.type}</p>
                                            <p className="text-xs text-muted-foreground">{alert.time}</p>
                                        </div>
                                    </div>
                                    <div className="text-sm font-bold">{alert.conf}</div>
                                </div>
                            ))
                        ) : (
                            <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                                No recent threats.
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
