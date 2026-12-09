import { useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Upload, MapPin, CheckCircle2, AlertTriangle, Loader2, Edit3, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import LocationPicker from '../components/maps/LocationPicker';
import CameraCapture from '../components/ui/CameraCapture';
import { PriorityBadge, SeverityBadge } from '../components/PriorityBadge';
import { ISSUE_CATEGORIES } from '../utils/constants';
import * as aiApi from '../api/ai';
import * as locationApi from '../api/location';
import * as complaintsApi from '../api/complaints';

const STEPS = ['photo', 'location', 'analyzing', 'confirm', 'success'];

// Allowed MIME types and max upload size for the file picker
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_MB = 10;

export default function ReportIssuePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [step, setStep] = useState('photo');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);

  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | requesting | granted | denied
  const [coords, setCoords] = useState(null); // { latitude, longitude }
  const [manualEntry, setManualEntry] = useState(false);

  const [area, setArea] = useState(null); // { address, ward, constituency, boundarySource }
  const [analysis, setAnalysis] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [editingCategory, setEditingCategory] = useState(false);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // ── Shared: accept a File (from camera or file picker) ──────────────────────
  const handleFile = useCallback((f) => {
    if (!f) return;
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setStep('location');
    requestGps();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Camera: open / capture / close ─────────────────────────────────────────
  const openCamera = () => setCameraOpen(true);

  const handleCameraCapture = useCallback((capturedFile) => {
    setCameraOpen(false);
    handleFile(capturedFile);
  }, [handleFile]);

  const handleCameraClose = () => setCameraOpen(false);

  // ── Upload: file-picker with type + size validation ─────────────────────────
  const handleUploadChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;

    if (!ALLOWED_TYPES.includes(f.type)) {
      setError('Please select a JPG, PNG, or WEBP image.');
      e.target.value = '';
      return;
    }
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_FILE_MB} MB.`);
      e.target.value = '';
      return;
    }
    setError('');
    handleFile(f);
  };

  // --- Step 2: GPS ----------------------------------------------------------
  const requestGps = () => {
    setGpsStatus('requesting');
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      setManualEntry(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setGpsStatus('granted');
      },
      () => {
        setGpsStatus('denied');
        setManualEntry(true);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const proceedToAnalysis = async () => {
    if (!coords) {
      setError('Please allow GPS or pick a location on the map before continuing.');
      return;
    }
    setError('');
    setStep('analyzing');
    try {
      const [aiResult, areaResult] = await Promise.all([
        aiApi.analyzeImage(buildFormData()),
        locationApi.identifyArea(coords.latitude, coords.longitude),
      ]);
      setAnalysis(aiResult.analysis);
      setUploadedImage(aiResult.image);
      setDescription(aiResult.analysis.description);
      setArea(areaResult);
      setStep('confirm');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong analyzing your photo. Please try again.');
      setStep('location');
    }
  };

  const buildFormData = () => {
    const fd = new FormData();
    fd.append('image', file);
    return fd;
  };

  // --- Step 4: Submit --------------------------------------------------------
  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const payload = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        imageUrl: uploadedImage.url,
        aiSource: analysis.aiSource,
        aiAnalysis: analysis,
        category: analysis.category,
        description,
      };
      const res = await complaintsApi.createComplaint(payload);
      setResult(res);
      setStep('success');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit your complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepIndex = STEPS.indexOf(step);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl text-ink-950">Report a Civic Issue</h1>
        <p className="text-ink-500 mt-1">Photo in, complaint routed — usually in under a minute.</p>
      </div>

      {/* Progress bar */}
      {step !== 'success' && (
        <div className="flex items-center gap-1.5 mb-8">
          {['photo', 'location', 'analyzing', 'confirm'].map((s, i) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= stepIndex ? 'bg-marigold-500' : 'bg-paper-300'}`} />
          ))}
        </div>
      )}

      {/* Camera modal — rendered outside AnimatePresence so it overlays everything */}
      {cameraOpen && (
        <CameraCapture onCapture={handleCameraCapture} onClose={handleCameraClose} />
      )}

      <AnimatePresence mode="wait">
        {step === 'photo' && (
          <Motion key="photo">
            <Card className="p-8 text-center">
              <Camera size={40} className="mx-auto text-ink-300 mb-4" />
              <h2 className="font-medium text-lg text-ink-900 mb-1">Take or upload a photo</h2>
              <p className="text-sm text-ink-500 mb-6">A clear photo helps our AI classify the issue accurately.</p>

              {error && (
                <p className="text-sm text-[#b23a2e] mb-4 flex items-center justify-center gap-1.5">
                  <AlertTriangle size={14} /> {error}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {/* ── Take Photo → opens live webcam via getUserMedia ── */}
                <button
                  type="button"
                  onClick={openCamera}
                  className="inline-flex items-center justify-center gap-2 bg-ink-900 text-paper-50 px-5 py-3 rounded-md text-sm font-medium hover:bg-ink-800 transition-colors"
                >
                  <Camera size={16} /> Take Photo
                </button>

                {/* ── Upload Image → system file picker ── */}
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    className="hidden"
                    ref={fileInputRef}
                    onChange={handleUploadChange}
                  />
                  <span className="inline-flex items-center justify-center gap-2 border border-ink-300 text-ink-800 px-5 py-3 rounded-md text-sm font-medium hover:bg-paper-200 transition-colors cursor-pointer">
                    <Upload size={16} /> Upload Image
                  </span>
                </label>
              </div>
            </Card>
          </Motion>
        )}

        {step === 'location' && (
          <Motion key="location">
            <Card className="p-6">
              {previewUrl && (
                <img src={previewUrl} alt="Uploaded issue" className="w-full h-48 object-cover rounded-md mb-5" />
              )}

              <div className="flex items-center gap-3 mb-4">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center ${gpsStatus === 'requesting' ? 'bg-marigold-400/20 pulse-ring' : 'bg-paper-200'}`}>
                  <MapPin size={17} className={gpsStatus === 'granted' ? 'text-[#3f7856]' : 'text-ink-700'} />
                </div>
                <div>
                  <p className="text-sm font-medium text-ink-900">
                    {gpsStatus === 'requesting' && 'Detecting your location…'}
                    {gpsStatus === 'granted' && 'Location detected'}
                    {gpsStatus === 'denied' && 'Location permission denied'}
                    {gpsStatus === 'idle' && 'Waiting for location…'}
                  </p>
                  {coords && (
                    <p className="text-xs text-ink-500 mono">
                      {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                    </p>
                  )}
                </div>
              </div>

              {(manualEntry || gpsStatus === 'denied') && (
                <div className="mb-4">
                  <p className="text-sm text-ink-700 mb-2 flex items-center gap-1.5">
                    <AlertTriangle size={14} className="text-[#d9772c]" />
                    Tap on the map to set your location manually.
                  </p>
                  <LocationPicker
                    latitude={coords?.latitude}
                    longitude={coords?.longitude}
                    onChange={(lat, lng) => setCoords({ latitude: lat, longitude: lng })}
                  />
                </div>
              )}

              {gpsStatus !== 'denied' && !manualEntry && (
                <button onClick={() => setManualEntry(true)} className="text-xs text-marigold-600 underline mb-4">
                  Enter location manually instead
                </button>
              )}

              {error && <p className="text-sm text-[#b23a2e] mb-3">{error}</p>}

              <Button variant="accent" className="w-full" onClick={proceedToAnalysis} disabled={!coords}>
                Continue to AI Analysis
              </Button>
            </Card>
          </Motion>
        )}

        {step === 'analyzing' && (
          <Motion key="analyzing">
            <Card className="p-10 text-center">
              <Loader2 size={36} className="mx-auto animate-spin text-marigold-500 mb-4" />
              <p className="font-medium text-ink-900">AI is analyzing the issue…</p>
              <p className="text-sm text-ink-500 mt-1">Identifying category, severity and the responsible department.</p>
              {error && (
                <div className="mt-5 text-sm text-[#b23a2e]">
                  {error}
                  <div className="mt-3">
                    <Button variant="outline" size="sm" onClick={() => setStep('location')}>Go back</Button>
                  </div>
                </div>
              )}
            </Card>
          </Motion>
        )}

        {step === 'confirm' && analysis && (
          <Motion key="confirm">
            <Card className="overflow-hidden">
              {uploadedImage && (
                <img src={uploadedImage.url} alt="Reported issue" className="w-full h-52 object-cover" />
              )}
              <div className="p-6 space-y-5">
                {analysis.confidence < 0.6 && (
                  <div className="bg-[#d9772c]/10 border border-[#d9772c]/30 text-[#8a4e1c] text-sm rounded-md p-3 flex gap-2">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                    AI confidence is low ({Math.round(analysis.confidence * 100)}%). Please verify the issue category below.
                  </div>
                )}
                {analysis.aiSource === 'mock' && (
                  <div className="bg-ink-100 border border-ink-300/40 text-ink-700 text-xs rounded-md p-3">
                    Demo mode: analyzed with a local heuristic (no GEMINI_API_KEY configured), not live Gemini AI.
                  </div>
                )}

                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Detected Issue</p>
                  {editingCategory ? (
                    <select
                      value={analysis.category}
                      onChange={(e) => setAnalysis({ ...analysis, category: e.target.value })}
                      className="w-full border border-paper-300 rounded-md px-3 py-2 text-sm bg-white"
                    >
                      {ISSUE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <div className="flex items-center justify-between">
                      <p className="font-display text-xl text-ink-950">{analysis.category}</p>
                      <button onClick={() => setEditingCategory(true)} className="text-xs text-marigold-600 flex items-center gap-1">
                        <Edit3 size={12} /> Edit
                      </button>
                    </div>
                  )}
                  <p className="text-sm text-ink-500 mt-1">Confidence: {Math.round(analysis.confidence * 100)}%</p>
                </div>

                <div className="flex gap-2">
                  <SeverityBadge severity={analysis.severity} />
                  <PriorityBadge priority={analysis.priority} />
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Description</p>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full border border-paper-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Department</p>
                  <p className="text-sm text-ink-800">{analysis.department}</p>
                </div>

                {area && (
                  <div>
                    <p className="text-xs uppercase tracking-wide text-ink-500 mb-1">Location</p>
                    <p className="text-sm text-ink-800">{area.address}</p>
                    <p className="text-sm text-ink-800">
                      {area.ward} • {area.constituency}
                      {area.boundarySource === 'demo' && <span className="text-ink-400"> (demo boundary data)</span>}
                    </p>
                  </div>
                )}

                {error && <p className="text-sm text-[#b23a2e]">{error}</p>}

                <div className="flex gap-3 pt-2">
                  <Button variant="outline" onClick={() => setStep('photo')} className="flex-1">
                    <RefreshCw size={15} /> Start over
                  </Button>
                  <Button variant="accent" onClick={handleSubmit} disabled={submitting} className="flex-1">
                    {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Submit Complaint'}
                  </Button>
                </div>
              </div>
            </Card>
          </Motion>
        )}

        {step === 'success' && result && (
          <Motion key="success">
            <Card className="p-8 text-center">
              <CheckCircle2 size={44} className="mx-auto text-[#3f7856] mb-4" />
              <h2 className="font-display text-2xl text-ink-950 mb-1">Complaint Successfully Reported</h2>
              <p className="text-ink-500 mb-6">Thank you — the right department has been notified.</p>

              <div className="bg-paper-100 rounded-lg p-5 text-left space-y-2 mb-6">
                <Row label="Complaint ID" value={result.complaint.complaintId} mono />
                <Row label="Status" value="Reported" />
                <Row label="Assigned Department" value={result.routing.department?.name || 'Pending manual routing'} />
                <Row label="Ward" value={result.routing.ward} />
              </div>

              {result.routing.warning && (
                <p className="text-xs text-[#8a4e1c] bg-[#d9772c]/10 rounded-md p-3 mb-6">{result.routing.warning}</p>
              )}

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => navigate('/citizen/history')}>
                  View My Complaints
                </Button>
                <Button variant="accent" className="flex-1" onClick={() => navigate(`/complaints/${result.complaint._id}`)}>
                  Track This Complaint
                </Button>
              </div>
            </Card>
          </Motion>
        )}
      </AnimatePresence>
    </div>
  );
}

function Motion({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -12 }}
      transition={{ duration: 0.25 }}
    >
      {children}
    </motion.div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-ink-500">{label}</span>
      <span className={`font-medium text-ink-900 ${mono ? 'mono' : ''}`}>{value}</span>
    </div>
  );
}
