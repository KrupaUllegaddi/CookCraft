// Downscale + re-encode photos on-device so phone camera shots fit the API payload cap.
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_LONG_EDGE = 1600;
const TARGET_BASE64_CHARS = 3 * 1024 * 1024;
const QUALITY_STEPS = [0.82, 0.72, 0.62, 0.5, 0.4];
const MAX_SHRINK_PASSES = 3;

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.readAsDataURL(blob);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That photo format is not supported. Try a JPEG or PNG.'));
    img.src = dataUrl;
  });
}

function scaleSize(width, height, maxEdge) {
  const longEdge = Math.max(width, height);
  if (!longEdge || longEdge <= maxEdge) return { width, height };
  const ratio = maxEdge / longEdge;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function encodeJpeg(canvas, quality) {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl, base64: dataUrl.split(',')[1] || '' };
}

export function getDataUrlMime(dataUrl = '') {
  const match = /^data:([^;]+);base64,/i.exec(String(dataUrl));
  return match ? match[1].toLowerCase() : '';
}

// Accepts a data URL or a File/Blob. Always resolves with a payload small enough to upload.
export async function prepareImageForScan(input, mimeType = '') {
  const isString = typeof input === 'string';
  const rawDataUrl = isString ? String(input) : await readAsDataUrl(input);
  const sourceMime = (mimeType || getDataUrlMime(rawDataUrl) || 'image/jpeg').toLowerCase();

  if (!rawDataUrl) throw new Error('Could not read that photo.');

  const img = await loadImage(rawDataUrl);
  const sourceLongEdge = Math.max(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height
  );

  // Small enough and in a supported format: send it as-is.
  const cleanSource = rawDataUrl.replace(/^data:[^;]+;base64,/, '');
  if (
    ALLOWED_MIME_TYPES.has(sourceMime) &&
    cleanSource.length <= TARGET_BASE64_CHARS &&
    sourceLongEdge <= MAX_LONG_EDGE
  ) {
    return { dataUrl: rawDataUrl, base64: cleanSource, mimeType: sourceMime, compressed: false };
  }

  const canvas = document.createElement('canvas');
  let { width, height } = scaleSize(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    MAX_LONG_EDGE
  );

  let result = { dataUrl: rawDataUrl, base64: cleanSource };

  for (let pass = 0; pass < MAX_SHRINK_PASSES; pass += 1) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Photo compression is not supported on this device.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Flatten transparency to white so JPEG encoding keeps receipts readable.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    result = encodeJpeg(canvas, QUALITY_STEPS[0]);
    for (let i = 1; i < QUALITY_STEPS.length && result.base64.length > TARGET_BASE64_CHARS; i += 1) {
      result = encodeJpeg(canvas, QUALITY_STEPS[i]);
    }

    if (result.base64.length <= TARGET_BASE64_CHARS) break;

    width = Math.max(1, Math.round(width * 0.75));
    height = Math.max(1, Math.round(height * 0.75));
  }

  if (result.base64.length > TARGET_BASE64_CHARS) {
    throw new Error('Photo is too large even after compression. Try a closer, simpler shot.');
  }

  return {
    dataUrl: result.dataUrl,
    base64: result.base64,
    mimeType: 'image/jpeg',
    compressed: true,
  };
}
