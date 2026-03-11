import React from 'react'
import { FileVideo, UploadCloud, ChevronRight, Loader2 } from 'lucide-react'

export default function UploadSection({
    file,
    handleFileChange,
    handleAnalyze,
    loading,
    error,
    triggerFileInput,
    fileInputRef,
    dragActive,
    handleDrag,
    handleDrop
}) {
    return (
        <div className="card p-6 md:p-8 w-full max-w-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h2 className="text-lg font-bold text-slate-800">Upload Video Footage</h2>
                    <p className="text-sm text-slate-500 mt-1">Select a video file to run historical AI analysis</p>
                </div>
            </div>

            <div
                className={`upload-area ${dragActive ? 'drag-over' : ''} ${loading ? 'opacity-50 pointer-events-none' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileInput}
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
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-14 h-14 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center shadow-sm">
                            <FileVideo size={28} />
                        </div>
                        <div className="text-center">
                            <p className="font-semibold text-slate-700">{file.name}</p>
                            <p className="text-xs text-slate-500 mt-1 uppercase font-semibold tracking-wider">Ready for analysis</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-14 h-14 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center shadow-sm">
                            <UploadCloud size={28} />
                        </div>
                        <div className="text-center">
                            <p className="font-semibold text-slate-700">Drag & drop your store footage here</p>
                            <p className="text-sm text-slate-500 mt-1">or click to browse from device</p>
                        </div>
                    </div>
                )}
            </div>

            {error && (
                <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center gap-2">
                    <span className="font-bold">Error:</span> {error}
                </div>
            )}

            <div className="mt-6 flex justify-end">
                <button
                    className="btn btn-primary w-full sm:w-auto px-8"
                    onClick={handleAnalyze}
                    disabled={!file || loading}
                >
                    {loading ? (
                        <>
                            <Loader2 size={18} className="animate-spin" />
                            Analyzing Footage...
                        </>
                    ) : (
                        <>
                            Analyze <ChevronRight size={18} />
                        </>
                    )}
                </button>
            </div>
        </div>
    )
}
