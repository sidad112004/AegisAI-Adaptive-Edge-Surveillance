import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Loader2, Play, CheckCircle, XCircle, Users, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function HumanReview() {
    const [categories, setCategories] = useState([]);
    const [reviewClips, setReviewClips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submittingClip, setSubmittingClip] = useState(null);
    const [feedbackData, setFeedbackData] = useState({});
    const [selectedVideo, setSelectedVideo] = useState(null);

    const fetchReviewClips = async () => {
        setLoading(true);
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/review_clips`);
            if (response.ok) {
                const data = await response.json();
                setReviewClips(data.clips || []);
            }
        } catch (err) {
            console.error("Failed to fetch review clips", err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/categories`);
            if (response.ok) {
                const data = await response.json();
                setCategories(data.categories);
            }
        } catch (err) {
            console.error("Failed to fetch categories", err);
        }
    };

    useEffect(() => {
        fetchReviewClips();
        fetchCategories();
    }, []);

    const submitFeedback = async (clipName) => {
        const fb = feedbackData[clipName];
        if (!fb || fb.is_suspicious === null) return;

        setSubmittingClip(clipName);
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/submit_feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clip_name: clipName,
                    is_suspicious: fb.is_suspicious,
                    category: fb.is_suspicious ? fb.category : null
                })
            });
            if (response.ok) {
                setReviewClips(prev => prev.filter(c => c !== clipName));
            } else {
                alert("Failed to submit feedback.");
            }
        } catch (err) {
            alert("Error submitting connection.");
        } finally {
            setSubmittingClip(null);
        }
    };

    const updateFeedback = (clipName, key, value) => {
        setFeedbackData(prev => ({
            ...prev,
            [clipName]: { ...(prev[clipName] || { is_suspicious: null, category: '' }), [key]: value }
        }));
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto h-full">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-6">
                <div className="flex flex-col gap-2">
                    <h1 className="text-3xl font-bold tracking-tight">AI Review Queue</h1>
                    <p className="text-muted-foreground">Human-in-the-loop validation for low-confidence AI predictions.</p>
                </div>
                <Badge variant={reviewClips.length > 0 ? "warning" : "secondary"} className="text-sm px-4 py-1.5">
                    Pending Reviews: {reviewClips.length}
                </Badge>
            </div>

            {loading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground mt-20">
                    <Loader2 className="h-10 w-10 animate-spin mb-4" />
                    <p>Loading AI Review Queue...</p>
                </div>
            ) : reviewClips.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-20 text-center text-muted-foreground mt-10">
                    <div className="h-20 w-20 bg-muted rounded-full flex items-center justify-center mb-6">
                        <CheckCircle className="h-10 w-10 text-success" />
                    </div>
                    <h2 className="text-xl font-bold text-foreground mb-2">Queue is Empty</h2>
                    <p className="max-w-md">The AI system is highly confident in all recent classifications. No human validation is required at this time.</p>
                    <Button variant="outline" className="mt-6" onClick={fetchReviewClips}>Refresh Queue</Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <AnimatePresence>
                        {reviewClips.map((clip, idx) => {
                            const fb = feedbackData[clip] || { is_suspicious: null, category: '' };

                            return (
                                <motion.div
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                                    transition={{ delay: idx * 0.05 }}
                                    key={clip}
                                >
                                    <Card className="overflow-hidden flex flex-col h-full border-border/50 hover:border-border transition-colors shadow-sm">
                                        <div className="relative aspect-video group bg-black cursor-pointer" onClick={() => setSelectedVideo(`http://${window.location.hostname}:5001/review_clips_static/${clip}`)}>
                                            <video src={`http://${window.location.hostname}:5001/review_clips_static/${clip}`} className="w-full h-full object-cover opacity-75 group-hover:opacity-50 transition-opacity" />
                                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <div className="bg-background/50 rounded-full p-3 backdrop-blur-sm border">
                                                    <Play className="h-6 w-6 text-foreground ml-1" />
                                                </div>
                                            </div>
                                            <Badge variant="warning" className="absolute top-2 left-2 shadow-sm font-mono tracking-widest bg-black/60 backdrop-blur-sm text-warning-foreground border-warning/50">
                                                {clip.split('_').pop()?.replace('.webm', '') || "FRAG"}
                                            </Badge>
                                        </div>

                                        <CardContent className="p-4 flex-1 flex flex-col gap-4">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">AI Prediction</span>
                                                <div className="flex items-center gap-2">
                                                    <AlertTriangle className="h-4 w-4 text-warning" />
                                                    <span className="font-bold">Suspicious Activity</span>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2 mt-auto">
                                                <Button
                                                    variant={fb.is_suspicious === true ? "destructive" : "outline"}
                                                    onClick={() => updateFeedback(clip, 'is_suspicious', true)}
                                                    className={`w-full ${fb.is_suspicious === true ? 'shadow-inner' : ''}`}
                                                >
                                                    <CheckCircle className="mr-2 h-4 w-4" /> Confirm
                                                </Button>
                                                <Button
                                                    variant={fb.is_suspicious === false ? "secondary" : "outline"}
                                                    onClick={() => updateFeedback(clip, 'is_suspicious', false)}
                                                    className={`w-full ${fb.is_suspicious === false ? 'shadow-inner opacity-80' : ''}`}
                                                >
                                                    <XCircle className="mr-2 h-4 w-4" /> Reject
                                                </Button>
                                            </div>

                                            {fb.is_suspicious === true && (
                                                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex flex-col gap-2">
                                                    <span className="text-xs font-medium text-muted-foreground">Assign Training Category:</span>
                                                    <select
                                                        className="w-full border rounded-md h-10 px-3 text-sm bg-background focus:ring-2 focus:ring-primary focus:outline-none"
                                                        value={fb.category}
                                                        onChange={(e) => updateFeedback(clip, 'category', e.target.value)}
                                                    >
                                                        <option value="" disabled>Select Label...</option>
                                                        {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                                    </select>
                                                </motion.div>
                                            )}

                                            <Button
                                                onClick={() => submitFeedback(clip)}
                                                disabled={fb.is_suspicious === null || submittingClip === clip || (fb.is_suspicious === true && !fb.category)}
                                                className="w-full mt-2 transition-all"
                                                variant={fb.is_suspicious === null ? "secondary" : (fb.is_suspicious ? "destructive" : "default")}
                                            >
                                                {submittingClip === clip ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Users className="h-4 w-4 mr-2" />}
                                                Submit Decision
                                            </Button>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            )}

            {selectedVideo && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
                    <div className="bg-card border rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-4 border-b">
                            <h3 className="font-bold flex items-center gap-2">
                                <Play className="h-4 w-4 text-primary" /> Review Evidence
                            </h3>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedVideo(null)} className="h-8 w-8">
                                <XCircle className="h-4 w-4" />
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
