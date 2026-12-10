import { CAR_FIELD_LIMITS } from '../types/car';

export interface CompressedImageResult {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
  sizeKb: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('The selected file is not a valid image.'));
      img.onload = () => resolve(img);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode compressed JPEG image.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Resizes an image client-side to maxWidth (default 1000px) and encodes as JPEG (~0.8 quality).
 * If the resulting data URL exceeds Firestore subcollection safe limit, adaptively steps down quality
 * so cross-device syncing never fails due to payload size.
 */
export async function compressCarImage(
  file: File,
  maxWidth = 1000,
  initialQuality = 0.8
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid photo (JPG, PNG, or WebP).');
  }

  const img = await loadImageFromFile(file);
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > maxWidth) {
    const ratio = maxWidth / targetWidth;
    targetWidth = Math.round(targetWidth * ratio);
    targetHeight = Math.round(targetHeight * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetWidth);
  canvas.height = Math.max(1, targetHeight);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not available in this browser.');
  }

  ctx.fillStyle = '#0E0E11';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  // Step down slightly only if the dataUrl exceeds our 340KB safety envelope
  const maxSafeChars = CAR_FIELD_LIMITS.maxPhotoDataUrlLength - 10000;
  while (dataUrl.length > maxSafeChars && quality > 0.45) {
    quality = Math.max(0.45, Number((quality - 0.1).toFixed(2)));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  // If still oversized (extremely detailed high-aspect image), scale dimensions down slightly
  if (dataUrl.length > maxSafeChars) {
    const scale = 0.75;
    canvas.width = Math.max(1, Math.round(canvas.width * scale));
    canvas.height = Math.max(1, Math.round(canvas.height * scale));
    ctx.fillStyle = '#0E0E11';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.65);
  }

  const blob = await canvasToBlob(canvas, quality);
  const sizeKb = Math.max(1, Math.round(blob.size / 1024));

  return {
    dataUrl,
    blob,
    width: canvas.width,
    height: canvas.height,
    sizeKb,
  };
}
