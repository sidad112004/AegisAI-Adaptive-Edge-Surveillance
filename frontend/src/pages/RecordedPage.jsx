import React, { useState, useRef, useEffect } from 'react'
import UploadSection from '../components/UploadSection'
import ResultPanel from '../components/ResultPanel'
import { useVideoStream } from '../context/VideoStreamContext'

export default function RecordedPage() {
    const {
        file, setFile,
        vidId, setVidId,
        liveEvents, setLiveEvents,
        streamFinished, setStreamFinished
    } = useVideoStream();

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [dragActive, setDragActive] = useState(false)

    const fileInputRef = useRef(null)

    // Setup Server-Sent Events (SSE) connection once a vid_id is generated
    useEffect(() => {
        if (!vidId) return

        // Only open a new connection if stream hasn't finished yet
        if (streamFinished) return;

        const eventSource = new EventSource(`http://${window.location.hostname}:5001/stream_results/${vidId}`)

        eventSource.onmessage = (e) => {
            const data = JSON.parse(e.data)

            if (data.status === 'finished') {
                setStreamFinished(true)
                eventSource.close()
            } else if (data.error) {
                setError(data.error)
                eventSource.close()
            } else if (data.event) {
                // Append new suspicious event to the bottom of the list dynamically
                setLiveEvents((prev) => {
                    // Prevent duplicate events based on timestamp if necessary, 
                    // but simple append is fine for SSE
                    return [...prev, data.event]
                })
            }
        }

        eventSource.onerror = () => {
            console.error("SSE connection lost.")
            eventSource.close()
        }

        return () => eventSource.close()
    }, [vidId, streamFinished, setLiveEvents, setStreamFinished])

    const handleDrag = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true)
        } else if (e.type === "dragleave") {
            setDragActive(false)
        }
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileChange(e.dataTransfer.files[0])
        }
    }

    const handleFileChange = (selectedFile) => {
        if (selectedFile && selectedFile.type.startsWith('video/')) {
            setFile(selectedFile)
            setError(null)
        } else {
            setError("Please select a valid video file.")
        }
    }

    const triggerFileInput = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click()
        }
    }

    const handleAnalyze = async () => {
        if (!file) return

        setLoading(true)
        setError(null)
        setVidId(null)
        setLiveEvents([])
        setStreamFinished(false)

        const formData = new FormData()
        formData.append('file', file)

        // API FETCH REMAINS EXACTLY SAME.
        try {
            const response = await fetch(`http://${window.location.hostname}:5001/upload`, {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) {
                throw new Error("Failed to upload video")
            }

            const data = await response.json()
            if (data.error) {
                throw new Error(data.error)
            }

            setVidId(data.vid_id)
        } catch (err) {
            setError(err.message || "An error occurred during API fetch.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex flex-col gap-6 w-full animate-in fade-in duration-500">
            <div className="flex gap-4 items-center">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200">1</div>
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Recorded Video Analysis</h2>
                    <p className="text-sm text-slate-500 mt-0.5">Upload pre-existing store footage for AI threat detection.</p>
                </div>
            </div>

            <div className="mt-4">
                {!vidId ? (
                    <UploadSection
                        file={file}
                        loading={loading}
                        error={error}
                        dragActive={dragActive}
                        fileInputRef={fileInputRef}
                        handleFileChange={handleFileChange}
                        handleAnalyze={handleAnalyze}
                        handleDrag={handleDrag}
                        handleDrop={handleDrop}
                        triggerFileInput={triggerFileInput}
                    />
                ) : (
                    <ResultPanel
                        vidId={vidId}
                        liveEvents={liveEvents}
                        streamFinished={streamFinished}
                        setVidId={setVidId}
                        setFile={setFile}
                        originalFile={file} // Pass original file for clipping
                    />
                )}
            </div>
        </div>
    )
}
