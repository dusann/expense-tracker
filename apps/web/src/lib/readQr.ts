// F12 (web): finds the QR code in a photo of a receipt or in a webcam frame, in the browser. Uses the
// built-in BarcodeDetector where the browser has one (Chrome on Android/macOS), else jsQR, which
// is loaded on first use (like the Excel writer) so it isn't part of the app's startup download.

type Detector = { detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

let detector: Promise<Detector | null> | undefined;

/** The browser's own QR detector, when it has one that supports QR codes. */
function nativeDetector(): Promise<Detector | null> {
  detector ??= (async () => {
    const BarcodeDetector = (
      globalThis as {
        BarcodeDetector?: DetectorClass & {
          getSupportedFormats?: () => Promise<string[]>;
        };
      }
    ).BarcodeDetector;
    if (!BarcodeDetector) return null;
    try {
      const formats = (await BarcodeDetector.getSupportedFormats?.()) ?? ['qr_code'];
      return formats.includes('qr_code') ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
    } catch {
      return null;
    }
  })();
  return detector;
}

/** Draws the source at most `maxSide` pixels on its long side and runs jsQR on it. */
async function jsQrAt(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxSide: number,
): Promise<string | null> {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(source, 0, 0, w, h);
  const { default: jsQR } = await import('jsqr');
  return jsQR(context.getImageData(0, 0, w, h).data, w, h)?.data ?? null;
}

/**
 * The text of the first QR code in the image, or null. A receipt photo is tall and its QR small, so
 * jsQR tries a few sizes: small is fast, large finds small codes.
 */
async function readQr(
  source: CanvasImageSource,
  width: number,
  height: number,
  sizes: number[],
): Promise<string | null> {
  const native = await nativeDetector();
  if (native) {
    try {
      const [code] = await native.detect(source);
      if (code) return code.rawValue;
    } catch {
      // Fall through to jsQR.
    }
  }
  for (const maxSide of sizes) {
    const text = await jsQrAt(source, width, height, maxSide);
    if (text) return text;
    if (maxSide >= Math.max(width, height)) break;
  }
  return null;
}

export async function readQrFromFile(file: Blob): Promise<string | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    return await readQr(bitmap, bitmap.width, bitmap.height, [1200, 2000, 3200]);
  } finally {
    bitmap.close();
  }
}

/** One webcam frame (called a few times a second while the camera is on). */
export function readQrFromVideo(video: HTMLVideoElement): Promise<string | null> {
  if (!video.videoWidth) return Promise.resolve(null);
  return readQr(video, video.videoWidth, video.videoHeight, [1280]);
}
