import * as THREE from 'three';

export interface SanctuaryTextureSet {
  steelGrainBump: THREE.CanvasTexture;
  basaltColor: THREE.CanvasTexture;
  basaltBump: THREE.CanvasTexture;
  ashGroundColor: THREE.CanvasTexture;
  ashGroundBump: THREE.CanvasTexture;
  woodCharColor: THREE.CanvasTexture;
  woodCharBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  tex: THREE.CanvasTexture,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createSanctuaryTextures(maxAnisotropy: number): SanctuaryTextureSet {
  // 1. Damascus / Brushed Forged Steel Grain (linear bump/roughness)
  const [steelCanvas, sCtx] = makeCanvas(256, 256);
  sCtx.fillStyle = '#808080';
  sCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = Math.floor(110 + Math.sin(y * 0.19) * 28 + (Math.random() - 0.5) * 30);
    sCtx.fillStyle = `rgb(${v},${v},${v})`;
    sCtx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const w = 16 + Math.random() * 48;
    const v = 90 + Math.floor(Math.random() * 80);
    sCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    sCtx.fillRect(x, y, w, 1);
  }
  const steelGrainBump = configureTexture(
    new THREE.CanvasTexture(steelCanvas),
    false,
    maxAnisotropy,
    2,
    4
  );

  // 2. Carved Basalt Stone Albedo & Bump
  const [basaltC, bcCtx] = makeCanvas(256, 256);
  const [basaltB, bbCtx] = makeCanvas(256, 256);
  bcCtx.fillStyle = '#2c292d';
  bcCtx.fillRect(0, 0, 256, 256);
  bbCtx.fillStyle = '#808080';
  bbCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const s = 1 + Math.random() * 3.5;
    const shade = 28 + Math.floor(Math.random() * 34);
    bcCtx.fillStyle = `rgb(${shade + 2},${shade},${shade + 4})`;
    bcCtx.fillRect(x, y, s, s);
    const bVal = 70 + Math.floor(Math.random() * 110);
    bbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bbCtx.fillRect(x, y, s, s);
  }
  // Subtle etched stone block joints
  bcCtx.strokeStyle = 'rgba(12,10,14,0.55)';
  bbCtx.strokeStyle = '#303030';
  bcCtx.lineWidth = 2;
  bbCtx.lineWidth = 2;
  for (let y = 32; y < 256; y += 64) {
    bcCtx.beginPath();
    bcCtx.moveTo(0, y);
    bcCtx.lineTo(256, y);
    bcCtx.stroke();
    bbCtx.beginPath();
    bbCtx.moveTo(0, y);
    bbCtx.lineTo(256, y);
    bbCtx.stroke();
  }
  const basaltColor = configureTexture(new THREE.CanvasTexture(basaltC), true, maxAnisotropy, 2, 2);
  const basaltBump = configureTexture(new THREE.CanvasTexture(basaltB), false, maxAnisotropy, 2, 2);

  // 3. Ash & Cracked Ember Ground Plane
  const [ashC, acCtx] = makeCanvas(512, 512);
  const [ashB, abCtx] = makeCanvas(512, 512);
  acCtx.fillStyle = '#1b1719';
  acCtx.fillRect(0, 0, 512, 512);
  abCtx.fillStyle = '#787878';
  abCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 4;
    const lum = 18 + Math.floor(Math.random() * 28);
    acCtx.fillStyle = `rgb(${lum + 4},${lum},${lum + 2})`;
    acCtx.fillRect(x, y, r, r);
    const bv = 60 + Math.floor(Math.random() * 125);
    abCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abCtx.fillRect(x, y, r, r);
  }
  // Subtle warm ash flecks
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    acCtx.fillStyle = i % 5 === 0 ? 'rgba(130, 54, 34, 0.25)' : 'rgba(110, 102, 98, 0.22)';
    acCtx.fillRect(x, y, 2, 2);
  }
  const ashGroundColor = configureTexture(
    new THREE.CanvasTexture(ashC),
    true,
    maxAnisotropy,
    14,
    14
  );
  const ashGroundBump = configureTexture(
    new THREE.CanvasTexture(ashB),
    false,
    maxAnisotropy,
    14,
    14
  );

  // 4. Charred Wood Bark (Bonfire logs)
  const [woodC, wcCtx] = makeCanvas(128, 128);
  const [woodB, wbCtx] = makeCanvas(128, 128);
  wcCtx.fillStyle = '#241814';
  wcCtx.fillRect(0, 0, 128, 128);
  wbCtx.fillStyle = '#707070';
  wbCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 3) {
    const c = 20 + Math.floor(Math.random() * 25);
    wcCtx.fillStyle = `rgb(${c + 12},${c + 2},${c})`;
    wcCtx.fillRect(x, 0, 2, 128);
    const b = 45 + Math.floor(Math.random() * 150);
    wbCtx.fillStyle = `rgb(${b},${b},${b})`;
    wbCtx.fillRect(x, 0, 2, 128);
  }
  for (let i = 0; i < 24; i++) {
    wcCtx.fillStyle = 'rgba(218, 84, 24, 0.55)';
    wcCtx.fillRect(Math.random() * 120, Math.random() * 120, 2, 6 + Math.random() * 12);
  }
  const woodCharColor = configureTexture(new THREE.CanvasTexture(woodC), true, maxAnisotropy, 1, 2);
  const woodCharBump = configureTexture(new THREE.CanvasTexture(woodB), false, maxAnisotropy, 1, 2);

  // 5. Soft Radial Contact Shadow Plane
  const [shadCanvas, shCtx] = makeCanvas(128, 128);
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.anisotropy = Math.max(1, maxAnisotropy);
  contactShadow.needsUpdate = true;

  return {
    steelGrainBump,
    basaltColor,
    basaltBump,
    ashGroundColor,
    ashGroundBump,
    woodCharColor,
    woodCharBump,
    contactShadow,
    dispose: () => {
      steelGrainBump.dispose();
      basaltColor.dispose();
      basaltBump.dispose();
      ashGroundColor.dispose();
      ashGroundBump.dispose();
      woodCharColor.dispose();
      woodCharBump.dispose();
      contactShadow.dispose();
    },
  };
}
