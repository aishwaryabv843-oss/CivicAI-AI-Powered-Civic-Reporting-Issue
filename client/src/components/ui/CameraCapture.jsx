import { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, X, RefreshCw, Check, AlertTriangle, FlipHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Button from './Button';

/**
 * CameraCapture – uses navigator.mediaDevices.getUserMedia() to open the live
 * webcam in a fullscreen modal overlay.
 *
 * Props:
 *   onCapture(file: File)  – called with a JPEG File when the user confirms.
 *   onClose()              – called when the user cancels without capturing.
 */
export default function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // 'requesting' | 'live' | 'captured' | 'denied' | 'unavailable' | 'error'
  const [cameraState, setCameraState] = useState('requesting');
  const [capturedDataUrl, setCapturedDataUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [facingMode, setFacingMode] = useState('environment'); // back camera by default

  // ── Stop all tracks and release the camera ─────────────────────────────────
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  // ── Start the camera ───────────────────────────────────────────────────────
  const startCamera = useCallback(async (facing = facingMode) => {
    stopStream();
    setCameraState('requesting');
    setErrorMsg('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState('unavailable');
      setErrorMsg('Your browser does not support camera access.');
      return;
    }

    const constraints = {
      video: {
        facingMode: { ideal: facing },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
      audio: false,
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState('live');
    } catch (err) {
      stopStream();
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraState('denied');
        setErrorMsg(
          'Camera permission was denied. Please allow camera access in your browser settings and try again.'
        );
      } else if (
        err.name === 'NotFoundError' ||
        err.name === 'DevicesNotFoundError' ||
        err.name === 'OverconstrainedError'
      ) {
        // Try without facing-mode constraint as a fallback
        try {
          const fallback = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
          streamRef.current = fallback;
          if (videoRef.current) {
            videoRef.current.srcObject = fallback;
            await videoRef.current.play();
          }
          setCameraState('live');
        } catch {
          setCameraState('unavailable');
          setErrorMsg('No camera was found on this device.');
        }
      } else {
        setCameraState('error');
        setErrorMsg(`Camera error: ${err.message || 'Unknown error.'}`);
      }
    }
  }, [facingMode, stopStream]);

  // Start on mount, stop on unmount
  useEffect(() => {
    startCamera();
    return () => stopStream();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Stop stream when navigating away
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) stopStream();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [stopStream]);

  // ── Capture a frame ────────────────────────────────────────────────────────
  const capture = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedDataUrl(dataUrl);
    setCameraState('captured');

    // Freeze video — keep stream alive so retake works without re-requesting permission
  }, []);

  // ── Retake ─────────────────────────────────────────────────────────────────
  const retake = useCallback(() => {
    setCapturedDataUrl(null);
    // Stream is still alive; resume playback
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
    setCameraState('live');
  }, []);

  // ── Flip camera (front / back) ─────────────────────────────────────────────
  const flipCamera = useCallback(() => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    setCapturedDataUrl(null);
    startCamera(nextFacing);
  }, [facingMode, startCamera]);

  // ── Confirm captured photo → convert to File → call onCapture ─────────────
  const confirmCapture = useCallback(() => {
    if (!capturedDataUrl) return;

    // Convert data URL → Blob → File
    const byteString = atob(capturedDataUrl.split(',')[1]);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
    const blob = new Blob([ab], { type: 'image/jpeg' });
    const filename = `photo_${Date.now()}.jpg`;
    const file = new File([blob], filename, { type: 'image/jpeg' });

    stopStream();
    onCapture(file);
  }, [capturedDataUrl, stopStream, onCapture]);

  // ── Close / cancel ─────────────────────────────────────────────────────────
  const handleClose = useCallback(() => {
    stopStream();
    onClose();
  }, [stopStream, onClose]);

  return (
    <AnimatePresence>
      <motion.div
        key="camera-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex flex-col bg-black"
        role="dialog"
        aria-modal="true"
        aria-label="Camera capture"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-black/70 absolute top-0 left-0 right-0 z-10">
          <span className="text-white font-medium text-sm flex items-center gap-2">
            <Camera size={16} />
            {cameraState === 'captured' ? 'Review Photo' : 'Take Photo'}
          </span>
          <button
            onClick={handleClose}
            className="text-white hover:text-paper-300 p-1.5 rounded-md"
            aria-label="Close camera"
          >
            <X size={20} />
          </button>
        </div>

        {/* Camera feed / preview area */}
        <div className="flex-1 flex items-center justify-center relative overflow-hidden">
          {/* Hidden canvas for capture */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Live video — hidden during captured state */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraState === 'captured' ? 'hidden' : 'block'}`}
            style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
          />

          {/* Captured image preview */}
          {cameraState === 'captured' && capturedDataUrl && (
            <img
              src={capturedDataUrl}
              alt="Captured"
              className="w-full h-full object-contain bg-black"
            />
          )}

          {/* Status overlays */}
          {cameraState === 'requesting' && (
            <StatusOverlay>
              <div className="animate-spin rounded-full border-4 border-white/30 border-t-white w-12 h-12 mb-4" />
              <p className="text-white text-sm">Requesting camera access…</p>
            </StatusOverlay>
          )}

          {(cameraState === 'denied' || cameraState === 'unavailable' || cameraState === 'error') && (
            <StatusOverlay>
              <AlertTriangle size={40} className="text-[#d9772c] mb-4" />
              <p className="text-white text-center text-sm max-w-xs">{errorMsg}</p>
              {cameraState === 'denied' && (
                <p className="text-white/60 text-xs text-center max-w-xs mt-2">
                  In Chrome: click the camera icon in the address bar → Allow → reload.
                </p>
              )}
              <button
                onClick={handleClose}
                className="mt-5 px-4 py-2 rounded-md bg-white/20 text-white text-sm hover:bg-white/30"
              >
                Close
              </button>
            </StatusOverlay>
          )}

          {/* Capture button (live mode) */}
          {cameraState === 'live' && (
            <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-6 items-center px-4">
              {/* Flip camera */}
              <button
                onClick={flipCamera}
                className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30"
                aria-label="Flip camera"
              >
                <FlipHorizontal size={18} className="text-white" />
              </button>

              {/* Shutter */}
              <button
                onClick={capture}
                className="w-16 h-16 rounded-full border-4 border-white bg-white/30 hover:bg-white/50 flex items-center justify-center transition-all"
                aria-label="Capture photo"
              >
                <div className="w-11 h-11 rounded-full bg-white" />
              </button>

              <div className="w-10 h-10" aria-hidden="true" /> {/* spacer */}
            </div>
          )}
        </div>

        {/* Bottom action bar (captured mode) */}
        {cameraState === 'captured' && (
          <div className="flex gap-4 justify-center px-6 py-5 bg-black/80">
            <Button
              variant="outline"
              className="flex-1 max-w-xs border-white/40 text-white hover:bg-white/10"
              onClick={retake}
            >
              <RefreshCw size={15} />
              Retake
            </Button>
            <Button
              variant="accent"
              className="flex-1 max-w-xs"
              onClick={confirmCapture}
            >
              <Check size={15} />
              Use Photo
            </Button>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function StatusOverlay({ children }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70">
      {children}
    </div>
  );
}
