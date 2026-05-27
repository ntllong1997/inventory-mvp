'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { X, ScanLine, Keyboard } from 'lucide-react';

interface Props {
  onScan: (barcode: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onScan, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animRef = useRef<number | null>(null);
  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [manualInput, setManualInput] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState('');

  const stopCamera = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const scanFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx || video.readyState < 2) {
      animRef.current = requestAnimationFrame(scanFrame);
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    // Try BarcodeDetector API (Chromium / Android)
    const BarcodeDetectorClass = (window as any).BarcodeDetector;
    if (BarcodeDetectorClass) {
      try {
        const detector = new BarcodeDetectorClass({
          formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upc_a', 'upc_e'],
        });
        const barcodes = await detector.detect(canvas);
        if (barcodes.length > 0) {
          const value = barcodes[0].rawValue;
          if (value && value !== lastScan) {
            setLastScan(value);
            stopCamera();
            onScan(value);
            return;
          }
        }
      } catch {}
    }

    animRef.current = requestAnimationFrame(scanFrame);
  }, [lastScan, onScan, stopCamera]);

  useEffect(() => {
    if (mode !== 'camera') {
      stopCamera();
      return;
    }

    setScanning(true);
    setCameraError('');

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' } })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
          animRef.current = requestAnimationFrame(scanFrame);
        }
        setScanning(false);
      })
      .catch((err) => {
        setCameraError(
          err.name === 'NotAllowedError'
            ? 'Camera permission denied. Use manual entry.'
            : 'Camera unavailable. Use manual entry.'
        );
        setMode('manual');
        setScanning(false);
      });

    return stopCamera;
  }, [mode, scanFrame, stopCamera]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      onScan(manualInput.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-sm bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
          <div className="flex items-center gap-2">
            <ScanLine className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-gray-100">Barcode Scanner</h2>
          </div>
          <button onClick={() => { stopCamera(); onClose(); }} className="btn btn-ghost btn-icon">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="flex border-b border-gray-700">
          <button
            onClick={() => setMode('camera')}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === 'camera' ? 'text-amber-400 border-b-2 border-amber-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Camera
          </button>
          <button
            onClick={() => setMode('manual')}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              mode === 'manual' ? 'text-amber-400 border-b-2 border-amber-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            Manual Entry
          </button>
        </div>

        {/* Camera view */}
        {mode === 'camera' && (
          <div className="relative">
            {scanning && (
              <div className="flex items-center justify-center h-56">
                <div className="spinner w-8 h-8" />
              </div>
            )}
            {cameraError ? (
              <div className="p-4 text-center">
                <p className="text-sm text-red-400 mb-3">{cameraError}</p>
                <button onClick={() => setMode('manual')} className="btn btn-secondary btn-sm">
                  <Keyboard className="w-3.5 h-3.5" />
                  Switch to Manual
                </button>
              </div>
            ) : (
              <div className="relative">
                <video
                  ref={videoRef}
                  className="w-full rounded-none"
                  style={{ maxHeight: '280px', objectFit: 'cover' }}
                  muted
                  playsInline
                />
                {/* Scan overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="relative w-48 h-32">
                    <div className="absolute inset-0 border-2 border-amber-400 rounded-lg opacity-60" />
                    <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-amber-400 rounded-tl-lg" />
                    <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-amber-400 rounded-tr-lg" />
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-amber-400 rounded-bl-lg" />
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-amber-400 rounded-br-lg" />
                    <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-amber-400 opacity-60 animate-pulse" />
                  </div>
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}

            {!cameraError && !scanning && (
              <p className="text-xs text-gray-500 text-center py-2 pb-3">
                Point camera at barcode · Tap Manual for keyboard input
              </p>
            )}
          </div>
        )}

        {/* Manual entry */}
        {mode === 'manual' && (
          <div className="p-4">
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="form-group">
                <label className="form-label">Enter Barcode</label>
                <input
                  type="text"
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  className="input text-center text-lg tracking-widest font-mono"
                  placeholder="0000000000000"
                  autoFocus
                  inputMode="numeric"
                />
              </div>
              <button
                type="submit"
                disabled={!manualInput.trim()}
                className="btn btn-primary w-full justify-center"
              >
                Confirm Barcode
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
