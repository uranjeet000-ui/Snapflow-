/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const CLOUDINARY_CLOUD_NAME = 'phqnf7tw';
export const CLOUDINARY_UPLOAD_PRESET = 'snapflow_videos';
export const CLOUDINARY_API_ENDPOINT = 'https://cloudinary.com';
export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`;
export const CLOUDINARY_AUTO_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

export async function uploadToCloudinary(
  input: File | Blob | string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (typeof input === 'string') {
    if (input.startsWith('http://') || input.startsWith('https://')) {
      if (input.includes('cloudinary.com') || input.includes('res.cloudinary.com')) {
        onProgress?.(100);
        return input;
      }
    }
    try {
      const res = await fetch(input);
      input = await res.blob();
    } catch {
      // ignore fetch error for data/blob urls if failed
    }
  }

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', input);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

    xhr.open('POST', CLOUDINARY_AUTO_UPLOAD_URL, true);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(Math.min(99, Math.max(1, percent)));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          if (data.secure_url) {
            onProgress?.(100);
            resolve(data.secure_url);
            return;
          }
        } catch {
          // parse error
        }
      }
      fallbackToDataUrl(input, onProgress, resolve);
    };

    xhr.onerror = () => {
      fallbackToDataUrl(input, onProgress, resolve);
    };

    xhr.send(formData);
  });
}

function fallbackToDataUrl(
  input: File | Blob | string,
  onProgress: ((percent: number) => void) | undefined,
  resolve: (val: string) => void
) {
  if (input instanceof File || input instanceof Blob) {
    const reader = new FileReader();
    reader.onload = () => {
      onProgress?.(100);
      resolve(String(reader.result || ''));
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(input);
  } else {
    onProgress?.(100);
    resolve(typeof input === 'string' ? input : '');
  }
}
