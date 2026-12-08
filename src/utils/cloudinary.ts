/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const CLOUDINARY_CLOUD_NAME = 'phqnf7tw';
export const CLOUDINARY_UPLOAD_PRESET = 'snapflow_videos';
export const CLOUDINARY_API_ENDPOINT = 'https://cloudinary.com';
export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`;
export const CLOUDINARY_AUTO_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;

/**
 * Ensures Cloudinary video URLs are formatted with .mp4 and H.264 codec for seamless Android Chrome playback.
 */
export function getCloudinaryVideoUrl(url: string): string {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (url.includes('cloudinary.com') || url.includes('res.cloudinary.com')) {
    if (url.includes('/upload/') && !url.includes('f_mp4')) {
      // Insert f_mp4,vc_h264,q_auto transformation for Android Chrome & mobile PWA compatibility
      url = url.replace('/upload/', '/upload/f_mp4,vc_h264,q_auto/');
    }
  }
  if (url.startsWith('http://')) {
    url = url.replace('http://', 'https://');
  } else if (url.startsWith('//')) {
    url = 'https:' + url;
  }
  return url;
}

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

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('file', input);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('resource_type', 'auto'); // Required for MP3 audio, videos, images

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
        } catch (err) {
          console.error('Cloudinary response parse error:', err);
        }
      }
      try {
        const errData = JSON.parse(xhr.responseText);
        const errMsg = errData?.error?.message || `Cloudinary upload failed with status ${xhr.status}`;
        reject(new Error(errMsg));
      } catch {
        fallbackToDataUrl(input, onProgress, resolve, reject);
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error during upload. Please check your internet connection.'));
    };

    xhr.send(formData);
  });
}

function fallbackToDataUrl(
  input: File | Blob | string,
  onProgress: ((percent: number) => void) | undefined,
  resolve: (val: string) => void,
  reject: (err: Error) => void
) {
  if (input instanceof File || input instanceof Blob) {
    const reader = new FileReader();
    reader.onload = () => {
      onProgress?.(100);
      resolve(String(reader.result || ''));
    };
    reader.onerror = () => reject(new Error('Failed to read local file for upload.'));
    reader.readAsDataURL(input);
  } else {
    onProgress?.(100);
    resolve(typeof input === 'string' ? input : '');
  }
}

