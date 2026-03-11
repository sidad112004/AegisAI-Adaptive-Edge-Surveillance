import React, { useState, useRef } from 'react';
import { Upload, FileVideo, PlusCircle, CheckCircle, AlertCircle } from 'lucide-react';

const CATEGORIES = [
    "Abuse", "Arrest", "Arson", "Assault", "Burglary", "Explosion",
    "Fighting", "NormalVideos", "RoadAccidents", "Robbery", "Shooting",
    "Shoplifting", "Stealing", "Vandalism"
];

export default function UploadDatasetPage() {
    const [file, setFile] = useState(null);
    const [category, setCategory] = useState(CATEGORIES[0]);
    const [uploading, setUploading] = useState(false);
    const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: '' }
    const fileInputRef = useRef(null);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setFeedback(null);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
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

    const handleDragOver = (e) => {
        e.preventDefault();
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
            const response = await fetch('http://localhost:5001/upload_manual_clip', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (response.ok) {
                setFeedback({ type: 'success', message: data.message });
                setFile(null); // Reset after successful upload
                if (fileInputRef.current) fileInputRef.current.value = '';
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
        <div className="p-8 max-w-4xl mx-auto h-full flex flex-col">
            <div className="mb-8">
                <h1 className="text-2xl flex items-center gap-3 font-semibold text-gray-[850] tracking-tight">
                    <div className="p-2 bg-indigo-50 rounded-xl">
                        <PlusCircle className="w-6 h-6 text-indigo-600" />
                    </div>
                    Manual Dataset Upload
                </h1>
                <p className="text-gray-500 mt-2 text-sm leading-relaxed max-w-2xl">
                    Upload existing local video files to instantly extract frames and safely integrate them into the dataset/Train folder for incremental AI learning.
                </p>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex-1 flex flex-col p-8">
                <div
                    className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center hover:bg-gray-50/50 hover:border-indigo-300 transition-colors cursor-pointer flex flex-col items-center justify-center shrink-0 mb-8"
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="video/mp4,video/webm"
                        onChange={handleFileSelect}
                    />

                    {file ? (
                        <>
                            <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4">
                                <FileVideo className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900">{file.name}</h3>
                            <p className="text-sm text-gray-500 mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                        </>
                    ) : (
                        <>
                            <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mb-4">
                                <Upload className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900">Click or drag video here</h3>
                            <p className="text-sm text-gray-500 mt-1">MP4 or WebM formats supported</p>
                        </>
                    )}
                </div>

                <div className="flex flex-col gap-2 max-w-md mx-auto w-full mb-8">
                    <label className="text-sm font-medium text-gray-700">Assign Training Category</label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="bg-gray-50 text-sm border-0 ring-1 ring-inset ring-gray-200 rounded-lg focus:ring-2 focus:ring-inset focus:ring-indigo-500 py-3 px-4 outline-none transition-shadow cursor-pointer"
                    >
                        {CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>

                <div className="flex flex-col items-center max-w-md mx-auto w-full mt-auto">
                    <button
                        onClick={handleSubmit}
                        disabled={!file || uploading}
                        className="w-full bg-indigo-600 outline-none hover:bg-indigo-700 text-white py-3.5 px-6 rounded-xl font-medium transition-all shadow-sm hover:shadow-md disabled:bg-indigo-300 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {uploading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                                Extracting Frames...
                            </>
                        ) : (
                            <>
                                <Upload className="w-5 h-5" />
                                Submit to Training Dataset
                            </>
                        )}
                    </button>

                    {feedback && (
                        <div className={`mt-6 w-full p-4 flex items-start gap-3 rounded-xl border ${feedback.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
                            {feedback.type === 'error' ? (
                                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            ) : (
                                <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                            )}
                            <p className="text-sm leading-relaxed">{feedback.message}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
