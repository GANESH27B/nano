import { useState, useRef, useEffect } from 'react';
import { Camera, SwitchCamera, Video, Square, Download, PlayCircle, Loader2 } from 'lucide-react';
import './App.css';

function App() {
  const [isRecording, setIsRecording] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState('user'); // 'user' or 'environment'
  const [recordings, setRecordings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  // Clean up streams on unmount
  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      if (streamRef.current) {
        stopCamera();
      }

      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: true
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error('Error accessing camera:', err);
      setErrorMsg(
        err.name === 'NotAllowedError'
          ? 'Permission to access camera was denied. Please allow access.'
          : 'Could not access the camera. Make sure you are using HTTPS or localhost.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    if (isRecording) {
      stopRecording();
    }
  };

  const toggleCamera = () => {
    setFacingMode((prevMode) => (prevMode === 'user' ? 'environment' : 'user'));
  };

  // Re-initialize camera when facingMode changes
  useEffect(() => {
    if (isCameraActive) {
      startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  const startRecording = () => {
    if (!streamRef.current) return;

    chunksRef.current = [];
    const options = { mimeType: 'video/webm;codecs=vp8,opus' };
    
    try {
      const mediaRecorder = new MediaRecorder(streamRef.current, options);
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordings((prev) => [
          ...prev,
          {
            id: Date.now(),
            url,
            name: `Recording_${new Date().toLocaleTimeString().replace(/:/g, '-')}.webm`
          }
        ]);
        chunksRef.current = [];
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error creating MediaRecorder:', err);
      setErrorMsg('Recording is not supported in this browser.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Mobile Video Capture</h1>
        <p>Record high-quality video directly from your device</p>
      </header>

      <main className="camera-container">
        {errorMsg && (
          <div style={{ color: 'var(--danger)', textAlign: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '8px' }}>
            {errorMsg}
          </div>
        )}

        <div className={`video-wrapper ${!isCameraActive ? 'inactive' : ''}`}>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`video-preview ${facingMode === 'environment' ? 'environment' : 'user'}`}
          />
          {!isCameraActive && !isLoading && (
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <Camera size={48} opacity={0.5} />
              <span>Camera is turned off</span>
            </div>
          )}
          {isLoading && (
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: 'var(--primary)' }}>
              <Loader2 size={48} className="lucide-spin" style={{ animation: 'spin 2s linear infinite' }} />
            </div>
          )}
          {isRecording && (
            <div className="recording-indicator">
              <div className="dot"></div>
              REC
            </div>
          )}
        </div>

        <div className="controls-grid">
          {!isCameraActive ? (
            <button className="btn btn-primary" onClick={startCamera}>
              <Camera size={20} />
              Start Camera
            </button>
          ) : (
            <>
              {!isRecording ? (
                <button className="btn btn-danger" onClick={startRecording}>
                  <Video size={20} />
                  Record
                </button>
              ) : (
                <button className="btn btn-danger" style={{ background: 'var(--bg-dark)', border: '1px solid var(--danger)' }} onClick={stopRecording}>
                  <Square size={20} fill="currentColor" />
                  Stop
                </button>
              )}
              <button className="btn" onClick={toggleCamera} disabled={isRecording}>
                <SwitchCamera size={20} />
                Flip
              </button>
              <button className="btn" onClick={stopCamera} style={{ gridColumn: 'span 2' }}>
                Turn Off Camera
              </button>
            </>
          )}
        </div>
      </main>

      {recordings.length > 0 && (
        <section className="recordings-list">
          <h2>
            <PlayCircle size={24} color="var(--primary)" />
            Your Recordings
          </h2>
          {recordings.map((rec) => (
            <div key={rec.id} className="recording-item">
              <video src={rec.url} controls className="recording-video" />
              <div className="recording-actions">
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginRight: 'auto', alignSelf: 'center' }}>
                  {rec.name}
                </span>
                <a href={rec.url} download={rec.name} className="btn" style={{ textDecoration: 'none', background: 'var(--primary)' }}>
                  <Download size={16} />
                  Save
                </a>
              </div>
            </div>
          ))}
        </section>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;
