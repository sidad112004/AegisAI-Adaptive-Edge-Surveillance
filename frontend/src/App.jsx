import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './layout/Layout';

// Pages
import Dashboard from './pages/Dashboard';
import VideoAnalysis from './pages/VideoAnalysis';
import LiveMonitoring from './pages/LiveMonitoring';
import ThreatAlerts from './pages/ThreatAlerts';
import HumanReview from './pages/HumanReview';
import DatasetManager from './pages/DatasetManager';
import NotificationLogs from './pages/NotificationLogs';

import { VideoStreamProvider } from './context/VideoStreamContext';
import { ThemeProvider } from './context/ThemeContext';

function App() {
    return (
        <ThemeProvider>
            <VideoStreamProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/" element={<Layout />}>
                            <Route index element={<Navigate to="/dashboard" replace />} />
                            <Route path="dashboard" element={<Dashboard />} />
                            <Route path="video-analysis" element={<VideoAnalysis />} />
                            <Route path="live-monitoring" element={<LiveMonitoring />} />
                            <Route path="threat-alerts" element={<ThreatAlerts />} />
                            <Route path="human-review" element={<HumanReview />} />
                            <Route path="dataset-manager" element={<DatasetManager />} />
                            <Route path="notifications" element={<NotificationLogs />} />
                            <Route path="settings" element={<div className="p-8"><h1 className="text-2xl font-bold">System Settings</h1><p className="text-muted-foreground mt-4">Configuration coming soon.</p></div>} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </VideoStreamProvider>
        </ThemeProvider>
    );
}

export default App;