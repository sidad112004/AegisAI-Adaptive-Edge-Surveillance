import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { UploadCloud, FileVideo, CheckCircle, AlertTriangle, Database, RefreshCcw, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DatasetManager() {
    const [file, setFile] = useState(null);
    const [categories, setCategories] = useState([]);
    const [category, setCategory] = useState("");
    const [uploading, setUploading] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const fileInputRef = useRef(null);

    // Real statistics dynamically fetched
    const [stats, setStats] = useState({
        totalSamples: 0,
        classes: 0,
        growth: "Updating..."
    });

    React.useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch(`http://${window.location.hostname}:5001/dataset_stats`);
                if (response.ok) {
                    const data = await response.json();
                    setCategories(data.categories);
                    setCategory(data.categories[0] || "");
                    setStats({
                        totalSamples: data.totalSamples,
                        classes: data.classes,
                        growth: "Real-time sync"
                    });
                }
            } catch (err) {
                console.error("Failed to fetch dataset stats", err);
            }
        };
        fetchStats();
    }, []);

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
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile.type.startsWith('video/')) {
                setFile(droppedFile);
                setFeedback(null);
            } else {
                setFeedback({ type: 'error', message: 'Please drop a valid video file.' });
            }
        }
    };

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setFeedback(null);
        }
    };

    const handleSubmit = async () => {
        if (!file) {
            setFeedback({ type: 'error', message: 'Please select a video file first.' });
            return;
        }

        setUploading(true);
        setFeedback(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);

        try {
            // Backend expects the original complex category names, but we'll map them loosely 
            // since the prompt requested these specific names for the UI.
            // (Assuming the backend creates new folders if they don't exist)
            const response = await fetch(`http://${window.location.hostname}:5001/upload_manual_clip`, {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                setFeedback({ type: 'success', message: data.message });
                setFile(null);
                if (fileInputRef.current) fileInputRef.current.value = '';

                // Update stats linearly
                setStats(prev => ({ ...prev, totalSamples: prev.totalSamples + 1, growth: "Updated just now" }));
            } else {
                setFeedback({ type: 'error', message: data.error || data.message || 'Upload failed' });
            }
        } catch (error) {
            setFeedback({ type: 'error', message: 'Failed to connect to the server.' });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full">
            <div className="flex flex-col gap-2 border-b pb-6">
                <h1 className="text-3xl font-bold tracking-tight">Training Dataset Manager</h1>
                <p className="text-muted-foreground">Upload and categorize manual video footage to expand the AI's detection capabilities.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-primary text-primary-foreground">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                            <Database className="h-4 w-4" /> Total Samples
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.totalSamples.toLocaleString()}</div>
                        <p className="text-xs text-primary-foreground/80 mt-1">{stats.growth}</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" /> Active Classes
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats.classes}</div>
                        <p className="text-xs text-muted-foreground mt-1">Categories analyzed</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <RefreshCcw className="h-4 w-4" /> Automated Pipeline
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">Active</div>
                        <p className="text-xs text-muted-foreground mt-1">Extracts ~1 frame/sec</p>
                    </CardContent>
                </Card>
            </div>

            <Card className="mt-4">
                <CardHeader>
                    <CardTitle>Ingest New Footage</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-8">
                    <div
                        className={`w-full max-w-3xl mx-auto h-64 border-2 border-dashed rounded-xl flex flex-col items-center justify-center transition-all ${dragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 bg-muted/10'} ${uploading ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}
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
                            accept="video/mp4,video/webm"
                            onChange={handleFileSelect}
                            disabled={uploading}
                        />

                        {file ? (
                            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center gap-4">
                                <div className="h-16 w-16 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                                    <FileVideo className="h-8 w-8" />
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-semibold">{file.name}</p>
                                    <p className="text-sm text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for extraction</p>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="flex flex-col items-center gap-4 text-muted-foreground">
                                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                                    <UploadCloud className="h-8 w-8" />
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-medium text-foreground">Drag & Drop Dataset Footage</p>
                                    <p className="text-sm">MP4, WebM formats supported</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="max-w-xl mx-auto w-full flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium">Assign Training Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>

                        <Button
                            onClick={handleSubmit}
                            disabled={!file || uploading}
                            className="w-full mt-2"
                            size="lg"
                        >
                            {uploading ? (
                                <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Extracting & Ingesting Frames...</>
                            ) : (
                                <><Database className="mr-2 h-5 w-5" /> Submit to Dataset</>
                            )}
                        </Button>

                        {feedback && (
                            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className={`mt-2 w-full p-4 rounded-lg border flex items-center gap-3 ${feedback.type === 'error' ? 'bg-destructive/10 border-destructivetext-destructive text-destructive' : 'bg-success/10 border-success text-success'}`}>
                                {feedback.type === 'error' ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle className="h-5 w-5" />}
                                <p className="text-sm font-medium">{feedback.message}</p>
                            </motion.div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
