import React, { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { PixelSprite } from './PixelSprite.jsx';
import { CATEGORIES, resolveIngredientMeta } from '../data/catalog.js';
import { scanIngredientsWithGemini } from '../lib/geminiScanner.js';
import { prepareImageForScan } from '../lib/imageCompress.js';
import { sfx } from '../lib/soundFX.js';

export function ScanReceiptModal({ isOpen, onClose, onAddScannedItems, ownerLabel }) {
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [scanError, setScanError] = useState(false);
  const [detectedItems, setDetectedItems] = useState([]);
  const [customChipName, setCustomChipName] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Stop the webcam whenever the scanner closes.
  useEffect(() => {
    if (!isOpen) setCameraOpen(false);
  }, [isOpen]);

  // Live webcam preview for laptops/desktops (and browsers without the native plugin).
  useEffect(() => {
    if (!cameraOpen) return undefined;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraOpen(false);
      setScanError(true);
      setStatusNote('This browser cannot open a camera. Use UPLOAD PHOTO instead.');
      return undefined;
    }

    let cancelled = false;
    let stream = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch (err) {
        if (cancelled) return;
        const name = String(err?.name || '');
        setCameraError(
          name === 'NotAllowedError'
            ? 'Camera permission is blocked. Allow it from the address-bar camera icon, or use UPLOAD PHOTO.'
            : name === 'NotFoundError'
              ? 'No camera found on this device. Use UPLOAD PHOTO instead.'
              : name === 'NotReadableError'
                ? 'The camera is busy in another app. Close it and try again, or use UPLOAD PHOTO.'
                : 'Could not open the camera. Use UPLOAD PHOTO instead.'
        );
        setScanError(true);
      }
    })();

    return () => {
      cancelled = true;
      stream?.getTracks?.().forEach((track) => track.stop());
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
    };
  }, [cameraOpen]);

  if (!isOpen) return null;

  const runGeminiScan = async (imageBase64, mimeType = 'image/jpeg') => {
    setStatusNote('Analyzing with Gemini 2.5 Flash...');

    const res = await scanIngredientsWithGemini({ imageBase64, mimeType });
    setScanning(false);

    if (!res.ok) {
      setScanError(true);
      setStatusNote(res.message || 'Could not scan photo.');
      setDetectedItems([]);
      return;
    }

    setScanError(false);
    setStatusNote(res.message);
    setDetectedItems(
      res.items.map((item, idx) => ({
        ...item,
        localId: `scan-${Date.now()}-${idx}`,
      }))
    );
  };

  const scanPhoto = async (source, mimeType = 'image/jpeg') => {
    sfx.scanBeam();
    setScanning(true);
    setScanError(false);
    setStatusNote('Optimizing photo...');

    try {
      const prepared = await prepareImageForScan(source, mimeType);
      setPreviewUrl(prepared.dataUrl);
      await runGeminiScan(prepared.dataUrl, prepared.mimeType);
    } catch (err) {
      setScanning(false);
      setScanError(true);
      setDetectedItems([]);
      setStatusNote(err?.message || 'Could not read that photo. Try another one.');
    }
  };

  const openLiveCamera = () => {
    setScanError(false);
    setCameraError('');
    setStatusNote('');
    setCameraOpen(true);
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera is still starting. Wait a second and try again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('Could not capture a frame. Use UPLOAD PHOTO instead.');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

    setCameraOpen(false);
    await scanPhoto(dataUrl, 'image/jpeg');
  };

  const handleTriggerCamera = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        const photo = await Camera.getPhoto({
          quality: 80,
          width: 1600,
          allowEditing: false,
          resultType: CameraResultType.Base64,
          source: CameraSource.Prompt,
        });
        if (photo?.base64String) {
          // Native captures come back as JPEG unless explicitly PNG/WebP.
          const fmt = String(photo.format || 'jpeg').toLowerCase();
          const mimeType = fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
          await scanPhoto(`data:${mimeType};base64,${photo.base64String}`, mimeType);
          return;
        }
      } catch (err) {
        const msg = String(err?.message || '').toLowerCase();
        if (msg.includes('cancel')) return;
      }
      fileInputRef.current?.click();
      return;
    }

    openLiveCamera();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    scanPhoto(file, file.type || 'image/jpeg');
    e.target.value = '';
  };

  const updateChip = (localId, patch) => {
    setDetectedItems((prev) =>
      prev.map((item) => {
        if (item.localId !== localId) return item;
        const merged = { ...item, ...patch };
        if (patch.name !== undefined) {
          const meta = resolveIngredientMeta(patch.name);
          merged.key = meta.key;
          merged.sprite = meta.sprite;
        }
        if (patch.qty !== undefined) {
          merged.quantity = patch.qty;
        }
        if (patch.expiryDays !== undefined) {
          merged.estimatedDaysToExpire = patch.expiryDays;
        }
        return merged;
      })
    );
  };

  const removeChip = (localId) => {
    setDetectedItems((prev) => prev.filter((item) => item.localId !== localId));
  };

  const handleAddCustomChip = (e) => {
    e.preventDefault();
    const trimmed = customChipName.trim();
    if (!trimmed) return;
    const meta = resolveIngredientMeta(trimmed);
    const days = Math.max(1, Math.round(meta.expiryHours / 24));
    setDetectedItems((prev) => [
      ...prev,
      {
        localId: `scan-custom-${Date.now()}`,
        key: meta.key,
        name: trimmed,
        quantity: 1,
        qty: 1,
        unit: meta.unit,
        category: meta.category,
        estimatedDaysToExpire: days,
        expiryDays: days,
        sprite: meta.sprite,
      },
    ]);
    setCustomChipName('');
  };

  const handleConfirmAddAll = () => {
    if (!detectedItems.length) return;
    onAddScannedItems(detectedItems);
    setDetectedItems([]);
    setPreviewUrl('');
    setStatusNote('');
    setScanError(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C241E]/75 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Scan Ingredients"
    >
      <div className="pixel-box relative max-h-[92vh] w-full max-w-3xl overflow-y-auto bg-[#F5E6D3] p-4 sm:p-6 dark:bg-[#1E1C19]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner modal"
          className="pixel-btn absolute right-3 top-3 bg-[#F9FAFB] px-2.5 py-1.5 text-[#2C241E]"
        >
          <PixelSprite name="close" size={15} />
        </button>

        <div className="flex items-center gap-2.5 pr-8">
          <div className="pixel-box-sm flex h-10 w-10 items-center justify-center bg-[#6BAF5D]">
            <PixelSprite name="camera" size={22} />
          </div>
          <div>
            <h2 className="font-pixel text-xs sm:text-sm text-[#2C241E] dark:text-[#F5E6D3]">
              GEMINI VISION SCANNER
            </h2>
            <p className="font-pixel-ui text-[10px] text-[#B57A4E] dark:text-[#D9A773]">
              gemini-2.5-flash • {ownerLabel || 'FRIDGE'}
            </p>
          </div>
        </div>

        {/* Camera / Upload Viewport */}
        <div className="pixel-box relative mt-4 overflow-hidden bg-[#1D2832] p-4 text-[#F9FAFB]">
          {(scanning || previewUrl || cameraOpen || detectedItems.length === 0) && (
            <div className="pixel-scan-beam" aria-hidden="true" />
          )}

          <div className="relative z-10 flex flex-col items-center justify-center gap-4 py-3 text-center">
            {cameraOpen ? (
              <div className="w-full max-w-xl">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  aria-label="Live camera preview"
                  className="mx-auto max-h-[45vh] w-full rounded-lg border-2 border-[#6BAF5D] bg-black object-contain"
                />
                {cameraError ? (
                  <p className="mt-2 text-xs font-bold text-[#FFD37A]">{cameraError}</p>
                ) : (
                  <p className="mt-2 font-pixel-ui text-[10px] text-[#9AE087]">
                    POINT AT YOUR FRIDGE OR A RECEIPT
                  </p>
                )}
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt="Scanned fridge or receipt"
                className="max-h-[45vh] rounded-lg border-2 border-[#6BAF5D] object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 py-4">
                <PixelSprite name="camera" size={44} />
                <div className="font-pixel text-[10px] text-[#9AE087]">
                  {scanning ? 'SCANNING...' : 'SNAP FRIDGE OR RECEIPT'}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />

            {cameraOpen ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={capturePhoto}
                  disabled={Boolean(cameraError)}
                  className="pixel-btn bg-[#6BAF5D] px-5 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB] disabled:opacity-60"
                >
                  <PixelSprite name="camera" size={16} />
                  <span>TAKE PHOTO</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCameraOpen(false)}
                  className="pixel-btn bg-[#A7D8FF] px-5 py-2.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
                >
                  <PixelSprite name="close" size={16} />
                  <span>CANCEL</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleTriggerCamera}
                  className="pixel-btn bg-[#6BAF5D] px-5 py-2.5 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
                >
                  <PixelSprite name="camera" size={16} />
                  <span>{scanning ? 'SCANNING...' : 'USE CAMERA'}</span>
                </button>
                <button
                  type="button"
                  disabled={scanning}
                  onClick={() => fileInputRef.current?.click()}
                  className="pixel-btn bg-[#A7D8FF] px-5 py-2.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
                >
                  <PixelSprite name="doc" size={16} />
                  <span>UPLOAD PHOTO</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {statusNote ? (
          <div
            className={`pixel-box-sm mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${
              scanError
                ? 'bg-[#FFF3D6] text-[#A62D27] dark:bg-[#34201E] dark:text-[#F9FAFB]'
                : 'bg-[#F9FAFB] text-[#2C241E] dark:bg-[#26231F] dark:text-[#F5E6D3]'
            }`}
          >
            <span className="text-xs font-medium">{statusNote}</span>
          </div>
        ) : null}

        {/* Editable Detected Ingredient Chips */}
        {detectedItems.length > 0 ? (
          <div className="pixel-box mt-4 bg-[#F9FAFB] p-4 dark:bg-[#26231F]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-pixel text-[11px] text-[#2C241E] dark:text-[#F5E6D3]">
                DETECTED ITEMS ({detectedItems.length})
              </h3>
              <span className="font-pixel-ui text-[10px] font-bold text-[#6BAF5D]">
                TAP TO EDIT
              </span>
            </div>

            <div className="space-y-2">
              {detectedItems.map((chip) => (
                <div
                  key={chip.localId}
                  className="pixel-box-sm flex flex-wrap items-center gap-2 bg-[#F5E6D3] p-2 dark:bg-[#2E2A25]"
                >
                  <PixelSprite name={chip.sprite} size={24} />
                  <input
                    type="text"
                    value={chip.name}
                    onChange={(e) => updateChip(chip.localId, { name: e.target.value })}
                    aria-label="Ingredient name"
                    className="min-w-[110px] flex-1 rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-1 text-xs font-bold text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                  />
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={chip.qty}
                    onChange={(e) =>
                      updateChip(chip.localId, { qty: Math.max(0.5, Number(e.target.value) || 1) })
                    }
                    aria-label="Quantity"
                    className="w-16 rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-1 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                  />
                  <input
                    type="text"
                    value={chip.unit}
                    onChange={(e) => updateChip(chip.localId, { unit: e.target.value })}
                    aria-label="Unit"
                    className="w-16 rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-1 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                  />
                  <select
                    value={chip.category}
                    onChange={(e) => updateChip(chip.localId, { category: e.target.value })}
                    aria-label="Category"
                    className="rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-1 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1 rounded border border-[#2C241E] bg-[#F9FAFB] px-2 py-1 dark:border-[#463B32] dark:bg-[#181715]">
                    <input
                      type="number"
                      min="1"
                      max="90"
                      value={chip.expiryDays}
                      onChange={(e) =>
                        updateChip(chip.localId, {
                          expiryDays: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      aria-label="Estimated days to expire"
                      className="w-10 bg-transparent text-xs font-bold text-[#2C241E] focus:outline-none dark:text-[#F5E6D3]"
                    />
                    <span className="font-pixel-ui text-[10px] text-[#B57A4E]">D</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeChip(chip.localId)}
                    aria-label={`Remove ${chip.name}`}
                    className="rounded border border-[#2C241E] bg-[#F9FAFB] p-1 hover:bg-[#E4574F] cursor-pointer"
                  >
                    <PixelSprite name="trash" size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddCustomChip} className="mt-3 flex gap-2">
              <input
                type="text"
                value={customChipName}
                onChange={(e) => setCustomChipName(e.target.value)}
                placeholder="Add missed item..."
                className="flex-1 rounded-lg border-2 border-[#2C241E] bg-[#F5E6D3] px-3 py-1.5 text-xs text-[#2C241E] dark:border-[#463B32] dark:bg-[#181715] dark:text-[#F5E6D3]"
              />
              <button
                type="submit"
                className="pixel-btn bg-[#A7D8FF] px-3 py-1.5 font-pixel-ui text-xs font-bold text-[#2C241E]"
              >
                + CHIP
              </button>
            </form>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                data-sfx="custom"
                onClick={handleConfirmAddAll}
                className="pixel-btn bg-[#6BAF5D] px-5 py-2.5 font-pixel text-[10px] text-[#F9FAFB]"
              >
                <PixelSprite name="check" size={15} />
                <span>SAVE TO FRIDGE (+15 XP)</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default ScanReceiptModal;
