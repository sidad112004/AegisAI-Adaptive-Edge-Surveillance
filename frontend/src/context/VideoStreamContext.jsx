import React, { createContext, useState, useContext } from 'react';

const VideoStreamContext = createContext();

export function VideoStreamProvider({ children }) {
    const [file, setFile] = useState(null);
    const [vidId, setVidId] = useState(null);
    const [liveEvents, setLiveEvents] = useState([]);
    const [streamFinished, setStreamFinished] = useState(false);

    const value = {
        file, setFile,
        vidId, setVidId,
        liveEvents, setLiveEvents,
        streamFinished, setStreamFinished
    };

    return (
        <VideoStreamContext.Provider value={value}>
            {children}
        </VideoStreamContext.Provider>
    );
}

export function useVideoStream() {
    return useContext(VideoStreamContext);
}
