import { TILE } from './worldData';

const LAYER_W = 512;
const LAYER_H = 270;

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOffscreen(w = LAYER_W, h = LAYER_H): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Draw horizontally seamlessly by wrapping across LAYER_W */
function drawWrapped(
  w: number,
  fn: (ox: number) => void
): void {
  fn(0);
  fn(-w);
  fn(w);
}

/** Paint a pixel-art gnarled tree with roots, shaded bark, branches, and leaf clusters */
function paintPixelTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  trunkW: number,
  lean: number,
  colors: { dark: string; mid: string; light: string; leafDark: string; leafMid: string; leafLight: string },
  rng: () => number,
  withCanopy: boolean
): void {
  const topY = 0;

  // Trunk & bark texture from ground up to canopy
  for (let y = baseY; y >= topY; y--) {
    const t = (baseY - y) / Math.max(1, baseY - topY);
    const sway = Math.round(Math.sin(t * 3.1 + lean) * 3 + lean * t * 8);
    // Flared roots near bottom, slight taper toward top
    const rootFlare = t < 0.16 ? Math.round((1 - t / 0.16) * (trunkW * 0.7)) : 0;
    const w = Math.max(3, Math.round(trunkW * (1 - t * 0.25)) + rootFlare);
    const x0 = Math.round(cx + sway - w / 2);

    ctx.fillStyle = colors.dark;
    ctx.fillRect(x0, y, w, 1);

    // Midtone bark core
    if (w >= 4) {
      ctx.fillStyle = colors.mid;
      ctx.fillRect(x0 + 1, y, Math.max(1, w - 3), 1);
    }
    // Left highlight edge + vertical bark ridges
    if (w >= 6 && (y % 5 !== 0 || rng() > 0.35)) {
      ctx.fillStyle = colors.light;
      ctx.fillRect(x0 + 1, y, Math.max(1, Math.floor(w * 0.22)), 1);
    }
    // Bark fissures
    if (w >= 8 && y % 7 === 0 && rng() > 0.4) {
      ctx.fillStyle = colors.dark;
      ctx.fillRect(x0 + Math.floor(w * 0.45), y, 1, 3);
    }
  }

  // Forked branches extending diagonally
  const branchCount = trunkW >= 10 ? 3 : 2;
  for (let b = 0; b < branchCount; b++) {
    const by = 42 + b * 24 + Math.floor(rng() * 14);
    const dir = b % 2 === 0 ? -1 : 1;
    const len = 18 + Math.floor(rng() * 22);
    for (let step = 0; step < len; step++) {
      const bx = Math.round(cx + lean * 5 + dir * step);
      const yy = Math.round(by - step * 0.65);
      const bw = Math.max(1, Math.round((1 - step / len) * (trunkW * 0.4)));
      ctx.fillStyle = colors.dark;
      ctx.fillRect(bx, yy, 2, bw + 1);
      if (bw >= 2) {
        ctx.fillStyle = colors.mid;
        ctx.fillRect(bx, yy, 1, bw);
      }
    }
  }

  // Leafy canopy clusters across upper portion
  if (withCanopy) {
    const clusterCount = trunkW >= 10 ? 9 : 5;
    for (let i = 0; i < clusterCount; i++) {
      const ox = cx + (rng() - 0.5) * (trunkW * 4.5);
      const oy = 6 + rng() * 58;
      const rx = 10 + rng() * 16;
      const ry = 6 + rng() * 10;

      // Dark base cluster
      ctx.fillStyle = colors.leafDark;
      for (let py = -ry; py <= ry; py += 2) {
        const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (py / ry) * (py / ry))));
        ctx.fillRect(Math.round(ox - span), Math.round(oy + py), span * 2, 2);
      }
      // Mid leaf stippling
      ctx.fillStyle = colors.leafMid;
      for (let py = -ry + 1; py <= ry * 0.5; py += 2) {
        const span = Math.round(rx * 0.78 * Math.sqrt(Math.max(0, 1 - (py / ry) * (py / ry))));
        if (span > 1) {
          ctx.fillRect(Math.round(ox - span - 1), Math.round(oy + py), span * 2, 2);
        }
      }
      // Top rim highlight clusters
      ctx.fillStyle = colors.leafLight;
      for (let k = 0; k < 4; k++) {
        const lx = Math.round(ox + (rng() - 0.5) * rx * 1.1);
        const ly = Math.round(oy - ry * 0.55 + rng() * 4);
        ctx.fillRect(lx, ly, 3 + Math.floor(rng() * 3), 2);
      }
    }
  }
}

/** Paint a tilted pixel-art sword stuck in the Hill of Swords */
function paintTiltedSword(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  height: number,
  tilt: number,
  bladeColor: string,
  edgeColor: string,
  hiltColor: string
): void {
  const steps = Math.max(8, height);
  for (let i = 0; i < steps; i++) {
    const sx = Math.round(bx + tilt * i);
    const sy = Math.round(by - i);
    ctx.fillStyle = bladeColor;
    ctx.fillRect(sx, sy, 2, 1);
    ctx.fillStyle = edgeColor;
    ctx.fillRect(sx, sy, 1, 1);
  }
  const hx = Math.round(bx + tilt * (steps * 0.72));
  const hy = Math.round(by - steps * 0.72);
  ctx.fillStyle = hiltColor;
  ctx.fillRect(hx - 4, hy, 9, 2);
  ctx.fillRect(hx, hy - 3, 2, 3);
}

export class EnvironmentRenderer {
  private layers: HTMLCanvasElement[][] = [];
  private gearCanvas: HTMLCanvasElement[] = [];

  constructor() {
    this.layers = [
      this.buildZone0Layers(),
      this.buildZone1Layers(),
      this.buildZoneCathedralLayers(),
      this.buildZoneCatacombsLayers(),
      this.buildZone2Layers(),
    ];
    this.gearCanvas = [
      this.bakeGear(46, 12, '#1f0d12', '#4c1a22'),
      this.bakeGear(30, 8, '#170a0e', '#3d151c'),
      this.bakeGear(22, 7, '#261016', '#5e202a'),
    ];
  }

  private bakeGear(radius: number, teeth: number, fill: string, rim: string): HTMLCanvasElement {
    const size = (radius + 10) * 2;
    const c = createOffscreen(size, size);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const cx = size / 2;
    const cy = size / 2;

    // Gear teeth
    ctx.fillStyle = rim;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillRect(-4, -radius - 6, 8, 8);
      ctx.restore();
    }

    // Outer wheel
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner spokes cutout look
    ctx.fillStyle = '#0d0406';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.35;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (radius * 0.52), cy + Math.sin(a) * (radius * 0.52), radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hub
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0305';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.1, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  private buildZone0Layers(): HTMLCanvasElement[] {
    const rng = makeRng(104729);

    // Layer 0: Misty far canopy and thin pale trunks (depth like reference image)
    const l0 = createOffscreen();
    const c0 = l0.getContext('2d')!;
    c0.imageSmoothingEnabled = false;
    // Soft atmospheric canopy band
    c0.fillStyle = '#202b28';
    c0.fillRect(0, 0, LAYER_W, 56);
    for (let i = 0; i < 24; i++) {
      const tx = Math.floor(rng() * LAYER_W);
      const tw = 3 + Math.floor(rng() * 4);
      const lean = (rng() - 0.5) * 0.4;
      drawWrapped(LAYER_W, (ox) => {
        paintPixelTree(
          c0,
          tx + ox,
          230,
          tw,
          lean,
          {
            dark: '#212c29',
            mid: '#2a3834',
            light: '#354741',
            leafDark: '#1b2623',
            leafMid: '#24322e',
            leafLight: '#2f403b',
          },
          rng,
          i % 2 === 0
        );
      });
    }
    // Misty distance wash
    const mist0 = c0.createLinearGradient(0, 100, 0, 220);
    mist0.addColorStop(0, 'rgba(42, 56, 52, 0)');
    mist0.addColorStop(1, 'rgba(42, 56, 52, 0.34)');
    c0.fillStyle = mist0;
    c0.fillRect(0, 100, LAYER_W, 120);

    // Layer 1: Midground gnarled trees + rich dark-green/ash canopy clusters
    const l1 = createOffscreen();
    const c1 = l1.getContext('2d')!;
    c1.imageSmoothingEnabled = false;
    const midPositions = [28, 86, 152, 214, 282, 344, 412, 470];
    for (const bx of midPositions) {
      const tw = 7 + Math.floor(rng() * 5);
      const lean = (rng() - 0.5) * 0.65;
      drawWrapped(LAYER_W, (ox) => {
        paintPixelTree(
          c1,
          bx + ox,
          236,
          tw,
          lean,
          {
            dark: '#121916',
            mid: '#1b2620',
            light: '#293b2f',
            leafDark: '#101914',
            leafMid: '#1b2b21',
            leafLight: '#2c4432',
          },
          rng,
          true
        );
      });
    }

    // Layer 2: Bold foreground dark trunks + hanging vines + deep leaf silhouettes
    const l2 = createOffscreen();
    const c2 = l2.getContext('2d')!;
    c2.imageSmoothingEnabled = false;
    const nearPositions = [48, 178, 308, 434];
    for (const bx of nearPositions) {
      const tw = 14 + Math.floor(rng() * 6);
      const lean = (rng() - 0.5) * 0.5;
      drawWrapped(LAYER_W, (ox) => {
        paintPixelTree(
          c2,
          bx + ox,
          248,
          tw,
          lean,
          {
            dark: '#090d0b',
            mid: '#121b16',
            light: '#203025',
            leafDark: '#0b110d',
            leafMid: '#152219',
            leafLight: '#243828',
          },
          rng,
          true
        );
        // Hanging moss vines from upper canopy
        for (let v = 0; v < 4; v++) {
          const vx = Math.round(bx + ox + (rng() - 0.5) * 44);
          const vh = 14 + Math.floor(rng() * 24);
          c2.fillStyle = '#1d2d21';
          c2.fillRect(vx, 48 + Math.floor(rng() * 14), 1, vh);
        }
      });
    }

    return [l0, l1, l2];
  }

  private buildZone1Layers(): HTMLCanvasElement[] {
    const rng = makeRng(229917);

    // Layer 0: Jagged mountain ridge bristling with tiny distant blades
    const l0 = createOffscreen();
    const c0 = l0.getContext('2d')!;
    c0.imageSmoothingEnabled = false;
    c0.fillStyle = '#171923';
    c0.beginPath();
    c0.moveTo(0, LAYER_H);
    for (let x = 0; x <= LAYER_W; x += 16) {
      const y = 128 + Math.sin(x * 0.025) * 18 + Math.cos(x * 0.06) * 10;
      c0.lineTo(x, y);
    }
    c0.lineTo(LAYER_W, LAYER_H);
    c0.closePath();
    c0.fill();

    // Distant tiny sword silhouettes along ridge
    c0.fillStyle = '#242736';
    for (let x = 8; x < LAYER_W; x += 14) {
      const ridgeY = Math.round(128 + Math.sin(x * 0.025) * 18 + Math.cos(x * 0.06) * 10);
      const h = 8 + Math.floor(rng() * 10);
      c0.fillRect(x, ridgeY - h, 1, h);
      c0.fillRect(x - 2, ridgeY - h + 3, 5, 1);
    }

    // Layer 1: Rolling ash hills studded with angled blades & tattered banners
    const l1 = createOffscreen();
    const c1 = l1.getContext('2d')!;
    c1.imageSmoothingEnabled = false;
    c1.fillStyle = '#1f212c';
    c1.beginPath();
    c1.moveTo(0, LAYER_H);
    for (let x = 0; x <= LAYER_W; x += 12) {
      const y = 152 + Math.sin(x * 0.036 + 1.2) * 14;
      c1.lineTo(x, y);
    }
    c1.lineTo(LAYER_W, LAYER_H);
    c1.closePath();
    c1.fill();

    for (let x = 10; x < LAYER_W; x += 18) {
      const hillY = Math.round(154 + Math.sin(x * 0.036 + 1.2) * 14);
      const tilt = (rng() - 0.5) * 0.35;
      const h = 16 + Math.floor(rng() * 18);
      drawWrapped(LAYER_W, (ox) => {
        paintTiltedSword(c1, x + ox, hillY + 4, h, tilt, '#494e5c', '#747c8e', '#3a2e28');
        if (rng() > 0.78) {
          // Tattered crimson banner
          c1.fillStyle = '#5c1419';
          c1.fillRect(x + ox + 2, hillY - h - 2, 7, 10);
          c1.fillStyle = '#821c24';
          c1.fillRect(x + ox + 2, hillY - h - 2, 5, 6);
        }
      });
    }

    // Layer 2: Large foreground greatswords & weathered stone cairns
    const l2 = createOffscreen();
    const c2 = l2.getContext('2d')!;
    c2.imageSmoothingEnabled = false;
    for (const bx of [44, 158, 286, 408]) {
      const h = 34 + Math.floor(rng() * 14);
      const tilt = (rng() - 0.5) * 0.25;
      drawWrapped(LAYER_W, (ox) => {
        // Cairn mound
        c2.fillStyle = '#15161e';
        c2.fillRect(bx + ox - 14, 186, 28, 50);
        c2.fillStyle = '#252834';
        c2.fillRect(bx + ox - 10, 182, 20, 6);
        paintTiltedSword(c2, bx + ox, 192, h, tilt, '#5b6273', '#9aa4b8', '#4a382c');
      });
    }

    return [l0, l1, l2];
  }

  private buildZoneCathedralLayers(): HTMLCanvasElement[] {
    const rng = makeRng(441907);

    // Layer 0: Distant drowned cathedral nave silhouettes & rose windows
    const l0 = createOffscreen();
    const c0 = l0.getContext('2d')!;
    c0.imageSmoothingEnabled = false;
    for (let x = 0; x < LAYER_W; x += 64) {
      const h = 135 + Math.floor(rng() * 55);
      c0.fillStyle = '#101d28';
      c0.fillRect(x + 8, LAYER_H - h, 36, h);
      for (let k = 0; k < 10; k++) {
        c0.fillRect(x + 8 + k * 2, LAYER_H - h - k * 2, Math.max(4, 36 - k * 4), 2);
      }
      // Faint glowing stained-glass rose circle
      c0.fillStyle = '#2c5b74';
      c0.fillRect(x + 22, LAYER_H - h + 20, 8, 12);
      c0.fillStyle = '#752b3f';
      c0.fillRect(x + 24, LAYER_H - h + 22, 4, 8);
    }

    // Layer 1: Flooded Gothic arches & broken stone buttresses
    const l1 = createOffscreen();
    const c1 = l1.getContext('2d')!;
    c1.imageSmoothingEnabled = false;
    for (let x = 16; x < LAYER_W; x += 128) {
      drawWrapped(LAYER_W, (ox) => {
        c1.fillStyle = '#132431';
        c1.fillRect(x + ox, 36, 16, 200);
        c1.fillRect(x + ox + 82, 36, 16, 200);
        c1.fillStyle = '#264458';
        c1.fillRect(x + ox + 13, 40, 2, 192);
        c1.fillRect(x + ox + 82, 40, 2, 192);
        c1.fillStyle = '#132431';
        c1.fillRect(x + ox, 28, 98, 14);
        // Hanging moss & dripping chain
        c1.fillStyle = '#2f5d6b';
        c1.fillRect(x + ox + 38, 42, 2, 26);
        c1.fillRect(x + ox + 58, 42, 2, 18);
      });
    }

    // Layer 2: Foreground weathered stone pillars & shattered stained-glass frames
    const l2 = createOffscreen();
    const c2 = l2.getContext('2d')!;
    c2.imageSmoothingEnabled = false;
    for (const bx of [68, 224, 384]) {
      drawWrapped(LAYER_W, (ox) => {
        c2.fillStyle = '#0c161e';
        c2.fillRect(bx + ox, 0, 18, LAYER_H);
        c2.fillStyle = '#1f3647';
        c2.fillRect(bx + ox + 2, 0, 3, LAYER_H);
        c2.fillStyle = '#4e7e99';
        c2.fillRect(bx + ox + 15, 0, 2, LAYER_H);
        c2.fillStyle = '#8b3248';
        c2.fillRect(bx + ox + 6, 86, 6, 3);
      });
    }

    return [l0, l1, l2];
  }

  private buildZoneCatacombsLayers(): HTMLCanvasElement[] {
    const rng = makeRng(559103);

    // Layer 0: Ossuary walls & bronze clockwork silhouettes
    const l0 = createOffscreen();
    const c0 = l0.getContext('2d')!;
    c0.imageSmoothingEnabled = false;
    c0.fillStyle = '#181310';
    c0.fillRect(0, 130, LAYER_W, 140);
    for (let x = 12; x < LAYER_W; x += 48) {
      const h = 110 + Math.floor(rng() * 50);
      c0.fillStyle = '#221b15';
      c0.fillRect(x, LAYER_H - h, 34, h);
      c0.fillStyle = '#3c2e22';
      for (let y = LAYER_H - h + 12; y < LAYER_H - 20; y += 12) {
        c0.fillRect(x + 6, y, 5, 4);
        c0.fillRect(x + 15, y, 5, 4);
        c0.fillRect(x + 24, y, 5, 4);
      }
    }

    // Layer 1: Iron pendulum beams & suspended bronze chains
    const l1 = createOffscreen();
    const c1 = l1.getContext('2d')!;
    c1.imageSmoothingEnabled = false;
    for (let x = 28; x < LAYER_W; x += 128) {
      drawWrapped(LAYER_W, (ox) => {
        c1.fillStyle = '#261e18';
        c1.fillRect(x + ox, 0, 14, LAYER_H);
        c1.fillStyle = '#4d3c2b';
        c1.fillRect(x + ox + 2, 0, 3, LAYER_H);
        // Vault crossbeam
        c1.fillStyle = '#2b221b';
        c1.fillRect(x + ox, 28, 128, 10);
        // Hanging iron chain
        c1.fillStyle = '#6f5942';
        for (let cy = 38; cy < 130; cy += 5) {
          c1.fillRect(x + ox + 64, cy, 2, 3);
        }
      });
    }

    // Layer 2: Foreground carved crypt pillars & ember braziers
    const l2 = createOffscreen();
    const c2 = l2.getContext('2d')!;
    c2.imageSmoothingEnabled = false;
    for (const bx of [54, 212, 378]) {
      drawWrapped(LAYER_W, (ox) => {
        c2.fillStyle = '#120e0b';
        c2.fillRect(bx + ox, 0, 20, LAYER_H);
        c2.fillStyle = '#33271e';
        c2.fillRect(bx + ox + 2, 0, 4, LAYER_H);
        c2.fillStyle = '#c2a05a';
        c2.fillRect(bx + ox + 7, 106, 6, 2);
      });
    }

    return [l0, l1, l2];
  }

  private buildZone2Layers(): HTMLCanvasElement[] {
    const rng = makeRng(330401);

    // Layer 0: Distant obsidian cathedral silhouettes
    const l0 = createOffscreen();
    const c0 = l0.getContext('2d')!;
    c0.imageSmoothingEnabled = false;
    for (let x = 0; x < LAYER_W; x += 64) {
      const spireH = 120 + Math.floor(rng() * 70);
      c0.fillStyle = '#190a0e';
      c0.fillRect(x + 12, LAYER_H - spireH, 24, spireH);
      // Pointed gothic top
      for (let k = 0; k < 12; k++) {
        c0.fillRect(x + 12 + k, LAYER_H - spireH - k * 2, Math.max(2, 24 - k * 2), 2);
      }
      // Lancet window slit
      c0.fillStyle = '#4c1218';
      c0.fillRect(x + 22, LAYER_H - spireH + 18, 4, 22);
    }

    // Layer 1: Gothic arches & hanging chains
    const l1 = createOffscreen();
    const c1 = l1.getContext('2d')!;
    c1.imageSmoothingEnabled = false;
    for (let x = 24; x < LAYER_W; x += 128) {
      drawWrapped(LAYER_W, (ox) => {
        c1.fillStyle = '#230d13';
        c1.fillRect(x + ox, 40, 14, 200);
        c1.fillRect(x + ox + 78, 40, 14, 200);
        // Crimson rim highlight
        c1.fillStyle = '#5a1b24';
        c1.fillRect(x + ox + 12, 42, 2, 196);
        c1.fillRect(x + ox + 78, 42, 2, 196);
        // Arch bridge
        c1.fillStyle = '#230d13';
        c1.fillRect(x + ox, 32, 92, 14);
        // Hanging iron chain
        c1.fillStyle = '#4f3a40';
        for (let cy = 46; cy < 118; cy += 4) {
          c1.fillRect(x + ox + 45, cy, 2, 3);
          c1.fillRect(x + ox + 44, cy + 2, 4, 1);
        }
      });
    }

    // Layer 2: Foreground obsidian sacrificial pillars
    const l2 = createOffscreen();
    const c2 = l2.getContext('2d')!;
    c2.imageSmoothingEnabled = false;
    for (const bx of [64, 232, 396]) {
      drawWrapped(LAYER_W, (ox) => {
        c2.fillStyle = '#120609';
        c2.fillRect(bx + ox, 0, 18, LAYER_H);
        c2.fillStyle = '#2c1017';
        c2.fillRect(bx + ox + 1, 0, 4, LAYER_H);
        c2.fillStyle = '#6b1a24';
        c2.fillRect(bx + ox + 16, 0, 2, LAYER_H);
        // Glowing crimson rune bands
        c2.fillStyle = '#a31616';
        c2.fillRect(bx + ox + 6, 95, 6, 2);
        c2.fillRect(bx + ox + 7, 130, 4, 2);
      });
    }

    return [l0, l1, l2];
  }

  public drawSkyAndParallax(
    ctx: CanvasRenderingContext2D,
    camX: number,
    z: number,
    tm: number,
    lightningFlash: number,
    humanity: number,
    bossPhase2: boolean,
    bloodEclipseLevel = 0
  ): void {
    const W = 480;
    const H = 270;

    // 1. Rich Twilight / Cathedral / Clockwork / Eclipse Gradient
    const SKY: [string, string, string][] = [
      ['#0d1416', '#1b2827', '#352b2d'],
      ['#0a0d16', '#181c28', '#312630'],
      ['#07111a', '#0f2230', '#1d3948'],
      ['#100d0a', '#211a14', '#382a1e'],
      ['#100508', '#2a090e', '#4d1016'],
    ];
    const sky = SKY[z] || SKY[0];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky[0]);
    g.addColorStop(0.55, sky[1]);
    g.addColorStop(1, sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (bloodEclipseLevel > 0.02) {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, `rgba(42, 4, 10, ${(bloodEclipseLevel * 0.72).toFixed(3)})`);
      bg.addColorStop(0.55, `rgba(98, 10, 18, ${(bloodEclipseLevel * 0.62).toFixed(3)})`);
      bg.addColorStop(1, `rgba(135, 16, 22, ${(bloodEclipseLevel * 0.55).toFixed(3)})`);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    if (lightningFlash > 0) {
      ctx.fillStyle = `rgba(180, 30, 30, ${lightningFlash * 0.045})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Stars
    ctx.fillStyle =
      bloodEclipseLevel > 0.4
        ? 'rgba(255, 130, 130, 0.35)'
        : humanity >= 2
          ? 'rgba(245, 225, 190, 0.4)'
          : 'rgba(255,255,255,0.3)';
    for (let i = 0; i < 40; i++) {
      ctx.fillRect((i * 97) % W, (i * 53) % 108, 1, 1);
    }

    // 3. The Crimson Eclipse (reacts to Blood Eclipse, humanity & zone)
    const eclipsePulse =
      (z === 4 || bloodEclipseLevel > 0.2) ? Math.sin(tm * 0.06) * (3 + bloodEclipseLevel * 3) : 0;
    const haloColor =
      bloodEclipseLevel > 0.35
        ? `rgba(210, 22, 32, ${(0.5 + bloodEclipseLevel * 0.3).toFixed(2)})`
        : humanity >= 2
          ? 'rgba(194, 145, 70, 0.35)'
          : humanity <= -2
            ? 'rgba(170, 16, 16, 0.65)'
            : 'rgba(130, 18, 18, 0.5)';
    ctx.fillStyle = haloColor;
    ctx.beginPath();
    ctx.arc(372, 60, 35 + bloodEclipseLevel * 10 + eclipsePulse, 0, Math.PI * 2);
    ctx.fill();
    if (bloodEclipseLevel > 0.25) {
      ctx.strokeStyle = `rgba(255, 75, 75, ${(bloodEclipseLevel * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(372, 60, 44 + Math.sin(tm * 0.09) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#060203';
    ctx.beginPath();
    ctx.arc(372, 60, 26 + bloodEclipseLevel * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bloodEclipseLevel > 0.35 ? '#ff3a3a' : humanity >= 2 ? '#c2a05a' : '#c81c1c';
    ctx.lineWidth = bloodEclipseLevel > 0.35 ? 2.5 : 2;
    ctx.stroke();

    // 4. Giant Iron Clock Gears in Zone 3 (Catacumbas del Reloj) and Zone 4 (Nexo del Eclipse)
    if (z === 3 || z === 4) {
      const spin = z === 3 ? tm * 0.008 : bossPhase2 ? tm * 0.012 : Math.sin(tm * 0.04) * 0.015;
      const gearSpecs: [number, number, number, number][] = [
        [0, 160, 74, spin],
        [1, 222, 108, -spin * 1.4],
        [2, 114, 114, -spin * 1.8],
      ];
      for (const [gi, gx, gy, ang] of gearSpecs) {
        const gc = this.gearCanvas[gi];
        const drawX = Math.round(gx - ((camX * 0.08) % 90));
        ctx.save();
        ctx.translate(drawX, gy);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.72;
        ctx.drawImage(gc, -gc.width / 2, -gc.height / 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    // 5. Three Seamless Baked Parallax Layers
    const speeds = [0.14, 0.34, 0.62];
    const zoneLayers = this.layers[z] || this.layers[0];
    for (let i = 0; i < 3; i++) {
      const layer = zoneLayers[i];
      const offset = ((Math.round(camX * speeds[i]) % LAYER_W) + LAYER_W) % LAYER_W;
      ctx.drawImage(layer, -offset, 0);
      ctx.drawImage(layer, LAYER_W - offset, 0);

      // Subtle volumetric twilight rays between layer 1 and 2
      if (i === 1 && (z < 3 || bloodEclipseLevel > 0.25)) {
        ctx.save();
        ctx.fillStyle =
          bloodEclipseLevel > 0.3
            ? `rgba(210, 32, 42, ${(0.045 + bloodEclipseLevel * 0.045).toFixed(3)})`
            : z === 0
              ? 'rgba(180, 205, 185, 0.045)'
              : z === 2
                ? 'rgba(110, 180, 210, 0.045)'
                : 'rgba(175, 165, 195, 0.04)';
        for (let r = 0; r < 3; r++) {
          const rx = ((r * 165 - Math.round(camX * 0.45)) % W + W) % W;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 28, 0);
          ctx.lineTo(rx - 32, H);
          ctx.lineTo(rx - 64, H);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  public drawTerrainTile(
    ctx: CanvasRenderingContext2D,
    i: number,
    px: number,
    gx: number,
    zz: number,
    tm: number
  ): void {
    const hs = (i * 2654435761) >>> 0;
    const h = hs % 13;

    // Ground Environmental Props (behind grass/stone rim)
    if (zz === 0) {
      if (h === 1) {
        ctx.fillStyle = '#2d3330';
        ctx.fillRect(px + 2, gx - 6, 11, 6);
        ctx.fillStyle = '#405e36';
        ctx.fillRect(px + 3, gx - 7, 8, 2);
      } else if (h === 4) {
        ctx.fillStyle = '#8fa89a';
        ctx.fillRect(px + 5, gx - 4, 2, 4);
        ctx.fillStyle = '#c8ded0';
        ctx.fillRect(px + 4, gx - 5, 4, 2);
      } else if (h === 9) {
        ctx.fillStyle = '#241a15';
        ctx.fillRect(px + 3, gx - 8, 9, 8);
        ctx.fillStyle = '#3c2a20';
        ctx.fillRect(px + 4, gx - 8, 4, 8);
      }
    } else if (zz === 1) {
      if (h % 3 === 1) {
        const tilt = h % 2 === 0 ? 1 : -1;
        ctx.fillStyle = '#7c8594';
        ctx.fillRect(px + 7, gx - 16, 2, 16);
        ctx.fillStyle = '#b4bcc9';
        ctx.fillRect(px + 7 + (tilt > 0 ? 0 : 1), gx - 16, 1, 14);
        ctx.fillStyle = '#4e3c30';
        ctx.fillRect(px + 4, gx - 12, 8, 2);
      } else if (h === 5) {
        ctx.fillStyle = '#cbc3ae';
        ctx.fillRect(px + 5, gx - 4, 5, 4);
        ctx.fillStyle = '#2a2420';
        ctx.fillRect(px + 6, gx - 3, 1, 1);
        ctx.fillRect(px + 8, gx - 3, 1, 1);
      }
    } else if (zz === 2) {
      // Sunken Cathedral tiles: dark water puddles & shattered stained glass shards
      if (h % 4 === 0) {
        const shimmer = 0.35 + 0.2 * Math.sin(tm * 0.08 + i);
        ctx.fillStyle = `rgba(92, 175, 206, ${shimmer.toFixed(2)})`;
        ctx.fillRect(px + 1, gx - 1, 14, 2);
      } else if (h === 7) {
        ctx.fillStyle = '#6b283c';
        ctx.fillRect(px + 5, gx - 7, 4, 7);
        ctx.fillStyle = '#4c8fb0';
        ctx.fillRect(px + 6, gx - 6, 2, 4);
      }
    } else if (zz === 3) {
      // Clockwork Catacombs: brass cog scraps & ossuary skulls
      if (h === 3) {
        ctx.fillStyle = '#7d6237';
        ctx.fillRect(px + 4, gx - 6, 7, 6);
        ctx.fillStyle = '#c2a05a';
        ctx.fillRect(px + 6, gx - 5, 3, 3);
      } else if (h === 8) {
        ctx.fillStyle = '#cbc3ae';
        ctx.fillRect(px + 4, gx - 4, 6, 4);
        ctx.fillStyle = '#211c17';
        ctx.fillRect(px + 5, gx - 3, 1, 1);
        ctx.fillRect(px + 8, gx - 3, 1, 1);
      }
    } else if (zz === 4) {
      if (h === 2) {
        ctx.fillStyle = '#2c1118';
        ctx.fillRect(px + 5, gx - 10, 5, 10);
        ctx.fillStyle = '#a31616';
        ctx.fillRect(px + 6, gx - 9, 1, 7);
      } else if (h === 8) {
        const glow = 0.4 + 0.3 * Math.sin(tm * 0.08 + i);
        ctx.fillStyle = `rgba(190, 30, 30, ${glow})`;
        ctx.fillRect(px + 4, gx - 1, 8, 1);
      }
    }

    // Layered Earth / Cathedral Stone / Catacombs / Basalt Substrata
    const DIRT_TOP = ['#3e2b20', '#2b2733', '#162733', '#2d231a', '#2b1015'][zz] || '#3e2b20';
    const DIRT_DEEP = ['#261913', '#1c1922', '#0d1821', '#1c150f', '#17080b'][zz] || '#261913';
    ctx.fillStyle = DIRT_TOP;
    ctx.fillRect(px, gx + 4, TILE, 36);
    ctx.fillStyle = DIRT_DEEP;
    ctx.fillRect(px, gx + 40, TILE, 270);

    // Subsurface rim shadow + pebbles/veins
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(px, gx + 4, TILE, 3);
    ctx.fillStyle =
      zz === 4
        ? 'rgba(160, 24, 24, 0.25)'
        : zz === 2
          ? 'rgba(110, 175, 200, 0.14)'
          : 'rgba(255,255,255,0.06)';
    ctx.fillRect(px + (hs % 10), gx + 10 + (hs % 16), 3, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(px + ((hs >> 3) % 11), gx + 18 + (hs % 24), 4, 3);

    // Rich Pixel-Art Turf / Stone Crust Top Edge
    const TURF_DARK = ['#243a1f', '#3b3e4a', '#1e3947', '#3f3224', '#481319'][zz] || '#243a1f';
    const TURF_MID = ['#3c6131', '#535866', '#2e5569', '#614d36', '#6b1d25'][zz] || '#3c6131';
    const TURF_LIGHT = ['#628f49', '#777e90', '#4f839c', '#8c7250', '#9e2a35'][zz] || '#628f49';

    ctx.fillStyle = TURF_MID;
    ctx.fillRect(px, gx, TILE, 4);
    ctx.fillStyle = TURF_DARK;
    ctx.fillRect(px, gx + 3, TILE, 2);
    ctx.fillStyle = TURF_LIGHT;
    ctx.fillRect(px, gx, TILE, 1);

    // Organic jagged grass/moss tufts or stone spikes across top pixel rim
    for (let xOff = 0; xOff < TILE; xOff += 2) {
      const tHash = ((hs >> xOff) ^ (xOff * 37)) & 7;
      if (tHash < 4) {
        const bladeH = tHash === 0 ? 3 : 2;
        ctx.fillStyle = tHash <= 1 ? TURF_LIGHT : TURF_MID;
        ctx.fillRect(px + xOff, gx - bladeH, 1, bladeH);
        if (tHash === 0) {
          ctx.fillStyle = TURF_DARK;
          ctx.fillRect(px + xOff + 1, gx + 1, 2, 2);
        }
      }
    }
  }
}
