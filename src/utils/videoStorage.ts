/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const DB_NAME = 'SnapFlowVideoDB';
const STORE_NAME = 'videos';
const DB_VERSION = 1;

export function openVideoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
  });
}

export async function storeVideoBlob(postId: string, blobOrUrl: Blob | string): Promise<void> {
  try {
    let blob: Blob;
    if (typeof blobOrUrl === 'string') {
      if (blobOrUrl.startsWith('data:')) {
        const res = await fetch(blobOrUrl);
        blob = await res.blob();
      } else if (blobOrUrl.startsWith('blob:')) {
        const res = await fetch(blobOrUrl);
        blob = await res.blob();
      } else {
        return;
      }
    } else {
      blob = blobOrUrl;
    }

    const db = await openVideoDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(blob, postId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Could not store video blob in IndexedDB:', err);
  }
}

export async function getVideoBlobUrl(postId: string): Promise<string | null> {
  try {
    const db = await openVideoDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(postId);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });

    if (blob) {
      return URL.createObjectURL(blob);
    }
    return null;
  } catch (err) {
    console.warn('Could not retrieve video blob from IndexedDB:', err);
    return null;
  }
}

export async function generateThumbnailFromVideoUrl(videoUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (!videoUrl) {
      resolve(null);
      return;
    }
    const vid = document.createElement('video');
    vid.crossOrigin = 'anonymous';
    vid.muted = true;
    vid.playsInline = true;
    vid.preload = 'auto';

    let resolved = false;
    const timeout = window.setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(null);
      }
    }, 4000);

    vid.onloadeddata = () => {
      vid.currentTime = 0.2;
    };

    vid.onseeked = () => {
      if (resolved) return;
      resolved = true;
      window.clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 540;
        canvas.height = 960;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl);
          return;
        }
      } catch {
        // ignore
      }
      resolve(null);
    };

    vid.onerror = () => {
      if (!resolved) {
        resolved = true;
        window.clearTimeout(timeout);
        resolve(null);
      }
    };

    vid.src = videoUrl;
    vid.load();
  });
}
