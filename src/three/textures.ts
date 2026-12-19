import * as THREE from 'three';

export interface FaceTextureOptions {
  skinHex: string;
  smileType: 'warm' | 'smirk' | 'soft' | 'bright';
  hasLashes?: boolean;
  hasFaintMustache?: boolean;
  hasBabyHairs?: boolean;
  lipColor?: string;
}

const textureCache = new Map<string, THREE.CanvasTexture>();

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor = true,
  maxAniso = 8
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution (1024x1024) transparent-background facial features
 * matching the exact expressive 3D eyes, upper-lid shadow, warm iris glow,
 * nose shadow, and confident smile of the reference images.
 * (Eyebrows are built as real 3D beveled meshes for authentic rim lighting.)
 */
export function createFaceDecalTexture(
  key: string,
  opts: FaceTextureOptions,
  maxAniso = 8
): THREE.CanvasTexture {
  const cacheKey = `face_v3:${key}:${JSON.stringify(opts)}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;

  // Subtle warm cheek & under-eye modeling
  const drawRadial = (x: number, y: number, r: number, color: string) => {
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(180, 90, 50, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  drawRadial(cx - 220, 625, 110, 'rgba(195, 82, 52, 0.16)');
  drawRadial(cx + 220, 625, 110, 'rgba(195, 82, 52, 0.16)');

  // Laid baby hairs along upper forehead corners for female characters
  if (opts.hasBabyHairs) {
    ctx.strokeStyle = '#181415';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + dir * 280, 128);
      ctx.quadraticCurveTo(cx + dir * 205, 152, cx + dir * 155, 116);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + dir * 355, 195);
      ctx.quadraticCurveTo(cx + dir * 310, 245, cx + dir * 332, 282);
      ctx.stroke();
    }
  }

  // Expressive Eyes — slightly enlarged for clear, vibrant 3D readability
  const eyeY = 482;
  const eyeOffset = 184;

  const drawEye = (ex: number, isRight: boolean) => {
    const dir = isRight ? 1 : -1;
    const ew = 192;
    const eh = 122;

    const traceEyeShape = () => {
      const left = ex - ew / 2;
      const right = ex + ew / 2;
      const top = eyeY - eh / 2;
      const bot = eyeY + eh / 2;

      ctx.beginPath();
      if (isRight) {
        ctx.moveTo(left + 14, top + 16);
        ctx.quadraticCurveTo(ex, top - 12, right - 9, top + 5);
        ctx.quadraticCurveTo(right + 5, eyeY + 9, right - 20, bot - 7);
        ctx.quadraticCurveTo(ex, bot + 12, left + 18, bot - 9);
        ctx.quadraticCurveTo(left - 2, eyeY + 5, left + 14, top + 16);
      } else {
        ctx.moveTo(left + 9, top + 5);
        ctx.quadraticCurveTo(ex, top - 12, right - 14, top + 16);
        ctx.quadraticCurveTo(right + 2, eyeY + 5, right - 18, bot - 9);
        ctx.quadraticCurveTo(ex, bot + 12, left + 20, bot - 7);
        ctx.quadraticCurveTo(left - 5, eyeY + 9, left + 9, top + 5);
      }
      ctx.closePath();
    };

    ctx.save();
    traceEyeShape();
    ctx.fillStyle = '#F7F5F0';
    ctx.fill();

    ctx.save();
    traceEyeShape();
    ctx.clip();

    const lidShadow = ctx.createLinearGradient(
      ex,
      eyeY - eh / 2,
      ex,
      eyeY + 14
    );
    lidShadow.addColorStop(0, 'rgba(35, 22, 16, 0.34)');
    lidShadow.addColorStop(0.45, 'rgba(55, 36, 28, 0.10)');
    lidShadow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lidShadow;
    ctx.fillRect(ex - ew, eyeY - eh, ew * 2, eh * 2);

    const irisX = ex - dir * 6;
    const irisY = eyeY + 2;
    const irisR = 59;

    ctx.fillStyle = '#180B05';
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR + 3, 0, Math.PI * 2);
    ctx.fill();

    const irisGrad = ctx.createRadialGradient(
      irisX,
      irisY + 16,
      9,
      irisX,
      irisY,
      irisR
    );
    irisGrad.addColorStop(0, '#78421F');
    irisGrad.addColorStop(0.55, '#4A240F');
    irisGrad.addColorStop(1, '#220F07');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(irisX, irisY, irisR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(168, 96, 48, 0.38)';
    ctx.beginPath();
    ctx.arc(irisX + 6, irisY + 23, 30, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#0B0705';
    ctx.beginPath();
    ctx.arc(irisX, irisY, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(irisX - 20, irisY - 19, 15, 13, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(irisX + 20, irisY + 17, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Fine natural lower eyelid rim (subtle warm-brown, NOT heavy black!)
    ctx.strokeStyle = 'rgba(54, 24, 12, 0.48)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - ew / 2 + 16, eyeY + eh / 2 - 7);
    ctx.quadraticCurveTo(
      ex,
      eyeY + eh / 2 + 9,
      ex + ew / 2 - 16,
      eyeY + eh / 2 - 7
    );
    ctx.stroke();

    // Bold, crisp dark upper eyelid / lash arc (exact match to Image 3!)
    ctx.strokeStyle = '#140E0C';
    ctx.lineWidth = opts.hasLashes ? 15 : 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isRight) {
      ctx.moveTo(ex - ew / 2 + 8, eyeY - eh / 2 + 16);
      ctx.quadraticCurveTo(ex, eyeY - eh / 2 - 12, ex + ew / 2 - 3, eyeY - eh / 2 + 6);
      ctx.lineTo(ex + ew / 2 + 2, eyeY + 4);
    } else {
      ctx.moveTo(ex - ew / 2 - 2, eyeY + 4);
      ctx.lineTo(ex - ew / 2 + 3, eyeY - eh / 2 + 6);
      ctx.quadraticCurveTo(ex, eyeY - eh / 2 - 12, ex + ew / 2 - 8, eyeY - eh / 2 + 16);
    }
    ctx.stroke();

    // Subtle thin dark inner/outer corner crease
    ctx.strokeStyle = 'rgba(20, 14, 12, 0.72)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(ex - dir * (ew / 2 - 10), eyeY - eh / 2 + 15);
    ctx.lineTo(ex - dir * (ew / 2 - 6), eyeY + eh / 2 - 14);
    ctx.stroke();

    if (opts.hasLashes) {
      const wingX = ex + dir * (ew / 2);
      ctx.strokeStyle = '#140E0C';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(wingX - dir * 4, eyeY - eh / 2 + 6);
      ctx.quadraticCurveTo(
        wingX + dir * 18,
        eyeY - eh / 2 - 8,
        wingX + dir * 28,
        eyeY - eh / 2 - 24
      );
      ctx.stroke();
    }

    ctx.restore();
  };

  drawEye(cx - eyeOffset, false);
  drawEye(cx + eyeOffset, true);

  // Subtle nose bridge & nostril base shadow under 3D sculpted nose
  drawRadial(cx, 622, 46, 'rgba(84, 34, 14, 0.24)');

  if (opts.hasFaintMustache) {
    const stacheGrad = ctx.createLinearGradient(cx - 80, 680, cx + 80, 680);
    stacheGrad.addColorStop(0, 'rgba(38, 22, 16, 0)');
    stacheGrad.addColorStop(0.5, 'rgba(38, 22, 16, 0.12)');
    stacheGrad.addColorStop(1, 'rgba(38, 22, 16, 0)');
    ctx.fillStyle = stacheGrad;
    ctx.beginPath();
    ctx.ellipse(cx, 680, 80, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Smile (matching Image 3's warm confident smile with corner dimple ticks)
  const mouthY = 740;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (opts.lipColor) {
    ctx.fillStyle = opts.lipColor;
    ctx.beginPath();
    ctx.moveTo(cx - 78, mouthY - 4);
    ctx.quadraticCurveTo(cx - 28, mouthY - 28, cx, mouthY - 18);
    ctx.quadraticCurveTo(cx + 28, mouthY - 28, cx + 78, mouthY - 4);
    ctx.quadraticCurveTo(cx, mouthY + 42, cx - 78, mouthY - 4);
    ctx.fill();

    ctx.strokeStyle = 'rgba(65, 20, 18, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 74, mouthY - 4);
    ctx.quadraticCurveTo(cx, mouthY + 14, cx + 74, mouthY - 4);
    ctx.stroke();
  } else if (opts.smileType === 'smirk') {
    ctx.strokeStyle = '#2B130B';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 68, mouthY + 4);
    ctx.quadraticCurveTo(cx + 16, mouthY + 16, cx + 78, mouthY - 18);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cx + 72, mouthY - 26);
    ctx.lineTo(cx + 86, mouthY - 10);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#29120A';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(cx - 94, mouthY - 14);
    ctx.quadraticCurveTo(cx, mouthY + 34, cx + 94, mouthY - 14);
    ctx.stroke();

    // Corner smile ticks
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(cx - 104, mouthY - 24);
    ctx.lineTo(cx - 86, mouthY - 6);
    ctx.moveTo(cx + 104, mouthY - 24);
    ctx.lineTo(cx + 86, mouthY - 6);
    ctx.stroke();

    // Subtle lower-lip cushion shadow
    ctx.strokeStyle = 'rgba(78, 34, 16, 0.28)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(cx - 34, mouthY + 32);
    ctx.quadraticCurveTo(cx, mouthY + 40, cx + 34, mouthY + 32);
    ctx.stroke();
  }

  const tex = finalizeTexture(canvas, true, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Generates the exact black t-shirt chest graphic from the user's Main Character reference.
 */
export function createPhotoSweatshirtTexture(maxAniso = 8): THREE.CanvasTexture {
  const cacheKey = 'outfit:photo_tee_v3';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#14151B';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.022)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, 2, 2);
  }

  const cx = size / 2;
  const cy = size * 0.49;

  ctx.save();
  const drawEmblemOutline = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 152, cy + 4);
    ctx.bezierCurveTo(cx - 142, cy - 82, cx - 52, cy - 118, cx, cy - 110);
    ctx.bezierCurveTo(cx + 52, cy - 118, cx + 142, cy - 82, cx + 152, cy + 4);
    ctx.bezierCurveTo(cx + 138, cy + 106, cx - 138, cy + 106, cx - 152, cy + 4);
    ctx.closePath();
  };

  drawEmblemOutline();
  ctx.fillStyle = '#EAECEF';
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.955, 0.945);
  ctx.translate(-cx, -cy);
  drawEmblemOutline();
  ctx.fillStyle = '#14151B';
  ctx.fill();
  ctx.clip();

  const bands = [
    { y: cy - 120, h: 34, color: '#14151B' },
    { y: cy - 86, h: 32, color: '#E8EBEF' },
    { y: cy - 54, h: 34, color: '#16171E' },
    { y: cy - 20, h: 32, color: '#E5E8EE' },
    { y: cy + 12, h: 38, color: '#15161C' },
    { y: cy + 50, h: 72, color: '#E3E6EC' },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.color;
    ctx.fillRect(cx - 170, b.y, 340, b.h);
  }

  ctx.fillStyle = '#14151B';
  ctx.fillRect(cx + 22, cy - 115, 28, 225);
  ctx.fillRect(cx - 64, cy - 100, 18, 90);

  ctx.fillStyle = '#14161D';
  ctx.beginPath();
  ctx.moveTo(cx - 155, cy + 88);
  ctx.lineTo(cx - 95, cy + 12);
  ctx.lineTo(cx - 42, cy + 52);
  ctx.lineTo(cx + 8, cy + 4);
  ctx.lineTo(cx + 62, cy + 48);
  ctx.lineTo(cx + 108, cy + 12);
  ctx.lineTo(cx + 155, cy + 88);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#E9ECF2';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 95, cy + 12);
  ctx.lineTo(cx - 72, cy + 36);
  ctx.moveTo(cx + 8, cy + 4);
  ctx.lineTo(cx + 30, cy + 28);
  ctx.moveTo(cx + 108, cy + 12);
  ctx.lineTo(cx + 124, cy + 38);
  ctx.stroke();

  ctx.restore();

  drawEmblemOutline();
  ctx.strokeStyle = '#EAECEF';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  const tex = finalizeTexture(canvas, true, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function createJosuuHoodieTexture(maxAniso = 8): THREE.CanvasTexture {
  const cacheKey = 'outfit:josuu_hoodie';
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1438CE';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 59) % size, (i * 113) % size, 2, 2);
  }

  ctx.fillStyle = '#F6F7FA';
  ctx.font = 'bold 88px Outfit, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('J', 376, 178);

  const tex = finalizeTexture(canvas, true, maxAniso);
  textureCache.set(cacheKey, tex);
  return tex;
}
