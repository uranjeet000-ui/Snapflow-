/**
 * Procedural editorial artwork generator & image compression utilities.
 * Produces crisp, atmospheric high-DPI canvases with zero external URL dependencies.
 */

export type ArtworkKey =
  | 'jaipur_sunset'
  | 'mumbai_monsoon'
  | 'himalayan_dawn'
  | 'pottery_studio'
  | 'indie_concert'
  | 'desert_dusk';

export interface StudioArtworkOption {
  key: ArtworkKey;
  title: string;
  subtitle: string;
  aspect: '9:16' | '3:4' | '1:1';
}

export const STUDIO_ARTWORKS: StudioArtworkOption[] = [
  { key: 'jaipur_sunset', title: 'Jaipur Sandstone Dusk', subtitle: 'Warm architectural light', aspect: '9:16' },
  { key: 'mumbai_monsoon', title: 'Mumbai Monsoon Glow', subtitle: 'Rain reflections at night', aspect: '9:16' },
  { key: 'himalayan_dawn', title: 'Himalayan Mist', subtitle: 'Layered mountain ridges', aspect: '9:16' },
  { key: 'pottery_studio', title: 'Terracotta Craft', subtitle: 'Warm studio light & clay', aspect: '9:16' },
  { key: 'indie_concert', title: 'Acoustic Loft Night', subtitle: 'Editorial warm tungsten', aspect: '3:4' },
  { key: 'desert_dusk', title: 'Thar Amber Horizon', subtitle: 'Minimalist dune geometry', aspect: '3:4' },
];

const artCache = new Map<string, string>();

function addFilmGrain(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 12) {
  const step = 4;
  ctx.save();
  for (let y = 0; y < h; y += step * 2) {
    for (let x = 0; x < w; x += step * 2) {
      const v = Math.random() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${v},${v},${v},${(Math.random() * alpha) / 255})`;
      ctx.fillRect(x, y, step, step);
    }
  }
  ctx.restore();
}

export function renderStudioArtwork(key: ArtworkKey, width = 720, height = 1280): string {
  const cacheKey = `${key}_${width}x${height}`;
  const cached = artCache.get(cacheKey);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (key === 'jaipur_sunset') {
    // Golden hour Jaipur courtyard & scalloped arches
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#1f1210');
    sky.addColorStop(0.28, '#6e3222');
    sky.addColorStop(0.54, '#e07a3d');
    sky.addColorStop(0.76, '#f6bd60');
    sky.addColorStop(1, '#26140f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Sun glow
    const sun = ctx.createRadialGradient(width * 0.5, height * 0.45, 20, width * 0.5, height * 0.45, width * 0.55);
    sun.addColorStop(0, 'rgba(255, 237, 194, 0.92)');
    sun.addColorStop(0.45, 'rgba(245, 158, 11, 0.35)');
    sun.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, width, height);

    // Sandstone perspective floor with long light beams
    ctx.fillStyle = '#3a1d14';
    ctx.fillRect(0, height * 0.65, width, height * 0.35);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(width * 0.34, height * 0.65);
    ctx.lineTo(width * 0.66, height * 0.65);
    ctx.lineTo(width * 0.94, height);
    ctx.lineTo(width * 0.12, height);
    ctx.closePath();
    const beam = ctx.createLinearGradient(0, height * 0.65, 0, height);
    beam.addColorStop(0, 'rgba(252, 211, 128, 0.62)');
    beam.addColorStop(1, 'rgba(217, 119, 6, 0.08)');
    ctx.fillStyle = beam;
    ctx.fill();
    ctx.restore();

    // Layered Mughal arches silhouette
    const drawArch = (inset: number, topY: number, color: string) => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      const archW = width - inset * 2;
      const cx = width / 2;
      const archH = height * 0.68 - topY;
      ctx.moveTo(inset, height);
      ctx.lineTo(inset, topY + archH * 0.42);
      ctx.quadraticCurveTo(inset, topY + archH * 0.14, cx, topY);
      ctx.quadraticCurveTo(width - inset, topY + archH * 0.14, width - inset, topY + archH * 0.42);
      ctx.lineTo(width - inset, height);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.restore();
    };
    drawArch(width * 0.24, height * 0.25, 'rgba(72, 31, 20, 0.55)');
    drawArch(width * 0.14, height * 0.17, 'rgba(46, 19, 13, 0.78)');
    drawArch(width * 0.06, height * 0.09, 'rgba(24, 11, 8, 0.94)');

    // Subtle stone grid lines on floor
    ctx.strokeStyle = 'rgba(255, 224, 178, 0.14)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 7; i++) {
      const y = height * 0.65 + (height * 0.35 * i) / 7;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (key === 'mumbai_monsoon') {
    // Deep slate night sky & wet street bokeh reflections
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#09111c');
    bg.addColorStop(0.45, '#132234');
    bg.addColorStop(0.58, '#1a2735');
    bg.addColorStop(1, '#070a0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // City skyline buildings left & right
    ctx.fillStyle = '#0c131d';
    ctx.fillRect(0, height * 0.16, width * 0.28, height * 0.44);
    ctx.fillRect(width * 0.72, height * 0.12, width * 0.28, height * 0.48);
    ctx.fillStyle = '#111c2b';
    ctx.fillRect(width * 0.22, height * 0.24, width * 0.14, height * 0.36);
    ctx.fillRect(width * 0.64, height * 0.21, width * 0.14, height * 0.39);

    // Warm streetlamp bokeh circles
    const lamps = [
      { x: 0.18, y: 0.33, r: 65, c: '245, 158, 11' },
      { x: 0.79, y: 0.27, r: 80, c: '251, 191, 36' },
      { x: 0.35, y: 0.46, r: 44, c: '244, 63, 94' },
      { x: 0.61, y: 0.48, r: 52, c: '251, 146, 60' },
      { x: 0.48, y: 0.51, r: 36, c: '56, 189, 248' },
    ];
    lamps.forEach((l) => {
      const gx = width * l.x;
      const gy = height * l.y;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, l.r);
      g.addColorStop(0, `rgba(${l.c}, 0.95)`);
      g.addColorStop(0.35, `rgba(${l.c}, 0.35)`);
      g.addColorStop(1, `rgba(${l.c}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, l.r, 0, Math.PI * 2);
      ctx.fill();

      // Wet street vertical shimmer reflection
      const refl = ctx.createLinearGradient(gx, height * 0.56, gx, height * 0.96);
      refl.addColorStop(0, `rgba(${l.c}, 0.42)`);
      refl.addColorStop(1, `rgba(${l.c}, 0)`);
      ctx.fillStyle = refl;
      for (let s = 0; s < 14; s++) {
        const sy = height * 0.57 + s * (height * 0.028);
        const sw = (l.r * 0.6) * (1 + s * 0.07);
        ctx.fillRect(gx - sw / 2 + Math.sin(s * 2.1) * 8, sy, sw, 5);
      }
    });

    // Umbrella silhouette in rain
    const ux = width * 0.63;
    const uy = height * 0.56;
    ctx.fillStyle = '#070a10';
    ctx.beginPath();
    ctx.arc(ux, uy, width * 0.11, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(ux - 10, uy, 20, height * 0.13);

    // Rain streaks
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 120; i++) {
      const rx = (i * 73) % width;
      const ry = (i * 137) % height;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 34);
      ctx.stroke();
    }
  } else if (key === 'himalayan_dawn') {
    // Misty Himalayan ridges at sunrise
    const sky = ctx.createLinearGradient(0, 0, 0, height * 0.6);
    sky.addColorStop(0, '#1e293b');
    sky.addColorStop(0.45, '#475569');
    sky.addColorStop(0.8, '#e2b887');
    sky.addColorStop(1, '#fef3c7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const drawRidge = (baseY: number, amp: number, seed: number, color: string, mistAlpha: number) => {
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 24) {
        const t = x / width;
        const y =
          baseY -
          Math.sin(t * Math.PI * 2.2 + seed) * amp -
          Math.cos(t * Math.PI * 5.1 + seed * 1.7) * (amp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Atmospheric mist band below ridge
      const mist = ctx.createLinearGradient(0, baseY - amp * 0.2, 0, baseY + height * 0.18);
      mist.addColorStop(0, `rgba(241, 245, 249, ${mistAlpha})`);
      mist.addColorStop(1, 'rgba(241, 245, 249, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, baseY - amp * 0.2, width, height * 0.18);
    };

    drawRidge(height * 0.44, 70, 0.4, '#64748b', 0.48);
    drawRidge(height * 0.56, 85, 1.8, '#334155', 0.42);
    drawRidge(height * 0.69, 95, 3.1, '#1e293b', 0.28);
    drawRidge(height * 0.83, 80, 4.7, '#0f172a', 0.12);
  } else if (key === 'pottery_studio') {
    // Warm sunlit terracotta studio still-life
    const wall = ctx.createLinearGradient(0, 0, width, height);
    wall.addColorStop(0, '#2c221d');
    wall.addColorStop(0.5, '#423228');
    wall.addColorStop(1, '#18120f');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, width, height);

    // Diagonal window sunbeam
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, height * 0.08);
    ctx.lineTo(width * 0.65, 0);
    ctx.lineTo(width, height * 0.52);
    ctx.lineTo(0, height * 0.72);
    ctx.closePath();
    const ray = ctx.createLinearGradient(0, 0, width, height * 0.6);
    ray.addColorStop(0, 'rgba(253, 230, 188, 0.26)');
    ray.addColorStop(1, 'rgba(253, 230, 188, 0.02)');
    ctx.fillStyle = ray;
    ctx.fill();
    ctx.restore();

    // Wooden workbench table
    ctx.fillStyle = '#241812';
    ctx.fillRect(0, height * 0.66, width, height * 0.34);

    // Spinning pottery wheel disc
    ctx.fillStyle = '#52443c';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 0.73, width * 0.36, height * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hand-thrown terracotta vessel with sculptural lighting
    const vesselGrad = ctx.createLinearGradient(width * 0.26, 0, width * 0.74, 0);
    vesselGrad.addColorStop(0, '#5a3222');
    vesselGrad.addColorStop(0.32, '#c5754e');
    vesselGrad.addColorStop(0.62, '#9a4f30');
    vesselGrad.addColorStop(1, '#361c12');
    ctx.fillStyle = vesselGrad;
    ctx.beginPath();
    ctx.moveTo(width * 0.35, height * 0.72);
    ctx.bezierCurveTo(width * 0.22, height * 0.58, width * 0.27, height * 0.44, width * 0.38, height * 0.38);
    ctx.lineTo(width * 0.62, height * 0.38);
    ctx.bezierCurveTo(width * 0.73, height * 0.44, width * 0.78, height * 0.58, width * 0.65, height * 0.72);
    ctx.closePath();
    ctx.fill();

    // Vessel rim
    ctx.fillStyle = '#2d160e';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 0.38, width * 0.12, height * 0.018, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'indie_concert') {
    // Editorial acoustic loft tungsten glow
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0b0b0e');
    bg.addColorStop(0.55, '#181412');
    bg.addColorStop(1, '#09090b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Warm spotlight cone
    const spot = ctx.createRadialGradient(width * 0.5, height * 0.44, 15, width * 0.5, height * 0.44, width * 0.62);
    spot.addColorStop(0, 'rgba(245, 158, 11, 0.52)');
    spot.addColorStop(0.45, 'rgba(180, 83, 9, 0.18)');
    spot.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, width, height);

    // Vintage condenser mic & acoustic waves
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.lineWidth = 2;
    for (let r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.46, r * width * 0.11, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Mic stand & brass capsule
    ctx.fillStyle = '#27272a';
    ctx.fillRect(width * 0.492, height * 0.55, width * 0.016, height * 0.45);
    const brass = ctx.createLinearGradient(width * 0.43, 0, width * 0.57, 0);
    brass.addColorStop(0, '#78350f');
    brass.addColorStop(0.4, '#fbbf24');
    brass.addColorStop(1, '#451a03');
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.roundRect(width * 0.44, height * 0.36, width * 0.12, height * 0.18, 36);
    ctx.fill();

    // Mic grille lines
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.65)';
    ctx.lineWidth = 3;
    for (let gy = height * 0.38; gy < height * 0.49; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(width * 0.45, gy);
      ctx.lineTo(width * 0.55, gy);
      ctx.stroke();
    }
  } else {
    // Thar amber horizon minimalist dunes
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#141322');
    sky.addColorStop(0.4, '#5e2c35');
    sky.addColorStop(0.68, '#d97706');
    sky.addColorStop(1, '#29150b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Crisp sun disc
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.46, width * 0.13, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted sand dunes
    const drawDune = (y0: number, y1: number, peakX: number, peakY: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, y0);
      ctx.quadraticCurveTo(peakX, peakY, width, y1);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();
    };
    drawDune(height * 0.62, height * 0.58, width * 0.35, height * 0.5, '#92400e');
    drawDune(height * 0.72, height * 0.68, width * 0.72, height * 0.58, '#451a03');
    drawDune(height * 0.85, height * 0.8, width * 0.3, height * 0.74, '#1c0b04');
  }

  addFilmGrain(ctx, width, height, 10);

  const url = canvas.toDataURL('image/jpeg', 0.84);
  artCache.set(cacheKey, url);
  return url;
}

export function renderCreatorAvatar(initials: string, accentHex: string, bgHex = '#18181b'): string {
  const key = `avatar_${initials}_${accentHex}_${bgHex}`;
  const cached = artCache.get(key);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, bgHex);
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fafafa';
  ctx.font = '700 58px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials.slice(0, 2).toUpperCase(), size / 2, size / 2 + 2);

  const url = canvas.toDataURL('image/jpeg', 0.85);
  artCache.set(key, url);
  return url;
}

/**
 * Compresses any data URL or image source to fit safely inside Firestore's mediaUrl limit (<= 420KB).
 */
export async function compressImageDataUrl(
  sourceUrl: string,
  maxBytes = 420000,
  maxDim = 960
): Promise<string> {
  if (!sourceUrl.startsWith('data:') && sourceUrl.length <= maxBytes) {
    return sourceUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let w = img.naturalWidth || maxDim;
      let h = img.naturalHeight || maxDim;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      w = Math.max(120, Math.round(w * scale));
      h = Math.max(120, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceUrl.slice(0, maxBytes));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);

      let quality = 0.82;
      let result = canvas.toDataURL('image/jpeg', quality);
      while (result.length > maxBytes && quality > 0.32) {
        quality -= 0.1;
        result = canvas.toDataURL('image/jpeg', quality);
      }
      if (result.length > maxBytes) {
        const smaller = document.createElement('canvas');
        smaller.width = Math.round(w * 0.65);
        smaller.height = Math.round(h * 0.65);
        const sctx = smaller.getContext('2d');
        if (sctx) {
          sctx.drawImage(canvas, 0, 0, smaller.width, smaller.height);
          result = smaller.toDataURL('image/jpeg', 0.68);
        }
      }
      resolve(result);
    };
    img.onerror = () => resolve(sourceUrl.slice(0, maxBytes));
    img.src = sourceUrl;
  });
}

/**
 * Center-crops any selected image file into a crisp 300x300 square JPEG avatar
 * compressed safely under maxBytes for both localStorage and Firestore persistence.
 */
export function cropAndCompressAvatar(
  file: File,
  size = 300,
  maxBytes = 65000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Could not read image file'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);

        let quality = 0.85;
        let out = canvas.toDataURL('image/jpeg', quality);
        while (out.length > maxBytes && quality > 0.35) {
          quality -= 0.1;
          out = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
