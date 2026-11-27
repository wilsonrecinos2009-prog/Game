import { WeatherKind } from './types';
import { CANVAS_H, CANVAS_W } from './worldData';

export const WEATHER_LABELS: Record<WeatherKind, string> = {
  ash: 'Ceniza en calma',
  rain: 'Lluvia negra',
  fog: 'Niebla del Estigma',
  blood_storm: 'Tempestad carmesí',
  blood_eclipse: 'Eclipse de Sangre',
};

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
}

interface SplashParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  crimson: boolean;
}

interface AshFlake {
  x: number;
  y: number;
  vy: number;
  phase: number;
  freq: number;
  size: 1 | 2;
  ember: boolean;
}

interface FogBank {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  layer: 0 | 1; // 0 = behind sprites, 1 = foreground veil
  alpha: number;
}

export interface WeatherUpdateInput {
  zone: number;
  inCombat: boolean;
  bossPhase2: boolean;
  humanity: number;
  camDeltaX: number;
  camX: number;
  getSurfaceY: (worldX: number) => number;
}

export class WeatherSystem {
  private current: WeatherKind = 'ash';
  private preEclipseWeather: WeatherKind = 'ash';
  private timer = 1100;
  private lastZone = 0;
  private bloodEclipseCooldown = 1400;
  private bloodEclipseRemaining = 0;

  // Smoothly lerped weather intensities (0..1)
  private rainLevel = 0;
  private ashLevel = 0.85;
  private fogLevel = 0.22;
  private crimsonLevel = 0;
  private bloodEclipseLevel = 0;
  private windX = -0.45;
  private combatSmooth = 0;

  private raindrops: RainDrop[] = [];
  private splashes: SplashParticle[] = [];
  private ashFlakes: AshFlake[] = [];
  private fogBanks: FogBank[] = [];

  constructor() {
    for (let i = 0; i < 115; i++) {
      this.raindrops.push({
        x: Math.random() * (CANVAS_W + 120) - 60,
        y: Math.random() * CANVAS_H,
        speed: 4.2 + Math.random() * 2.6,
        len: 6 + Math.floor(Math.random() * 6),
        alpha: 0.28 + Math.random() * 0.35,
      });
    }

    for (let i = 0; i < 82; i++) {
      this.ashFlakes.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        vy: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        freq: 0.02 + Math.random() * 0.03,
        size: i % 5 === 0 ? 2 : 1,
        ember: i % 4 === 0,
      });
    }

    for (let i = 0; i < 18; i++) {
      const layer = i < 9 ? 0 : 1;
      this.fogBanks.push({
        x: Math.random() * (CANVAS_W + 180) - 90,
        y: layer === 0 ? 112 + Math.random() * 90 : 88 + Math.random() * 125,
        w: 75 + Math.floor(Math.random() * 95),
        h: 12 + Math.floor(Math.random() * 16),
        speed: (layer === 0 ? 0.14 : 0.28) + Math.random() * 0.16,
        layer,
        alpha: 0.06 + Math.random() * 0.08,
      });
    }
  }

  public getCurrentKind(): WeatherKind {
    return this.current;
  }

  public isBloodEclipse(): boolean {
    return this.current === 'blood_eclipse';
  }

  public getBloodEclipseLevel(): number {
    return this.bloodEclipseLevel;
  }

  public getLabel(): string {
    return WEATHER_LABELS[this.current];
  }

  public resetForZone(zone: number): void {
    this.lastZone = zone;
    this.current = zone === 1 || zone === 2 ? 'rain' : zone === 3 ? 'fog' : zone === 4 ? 'blood_storm' : 'ash';
    this.preEclipseWeather = this.current;
    this.bloodEclipseRemaining = 0;
    this.bloodEclipseCooldown = 1400;
    this.bloodEclipseLevel = 0;
    this.timer = 1150;
    this.splashes = [];
  }

  private pickNextWeather(zone: number, humanity: number): WeatherKind {
    const pools: Record<number, WeatherKind[]> = {
      0: ['ash', 'fog', 'ash', 'rain'],
      1: ['rain', 'fog', 'rain', 'ash'],
      2: ['rain', 'fog', 'rain'],
      3: ['fog', 'ash', 'fog'],
      4: humanity <= -2 ? ['blood_storm', 'fog', 'blood_storm'] : ['ash', 'fog', 'blood_storm'],
    };
    const pool = pools[zone] || pools[0];
    const candidates = pool.filter((w) => w !== this.current);
    const list = candidates.length > 0 ? candidates : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  public step(input: WeatherUpdateInput, tm: number): void {
    const { zone, inCombat, bossPhase2, humanity, camDeltaX, camX, getSurfaceY } = input;

    if (zone !== this.lastZone) {
      this.lastZone = zone;
      const zoneDefault: WeatherKind =
        zone === 1 || zone === 2 ? 'rain' : zone === 3 ? 'fog' : 'ash';
      this.preEclipseWeather = zoneDefault;
      if (this.bloodEclipseRemaining <= 0) {
        this.current = zoneDefault;
      }
      this.timer = 900;
    }

    // Periodic Blood Eclipse cycle across all zones
    if (this.bloodEclipseRemaining > 0) {
      this.bloodEclipseRemaining--;
      this.current = 'blood_eclipse';
      if (this.bloodEclipseRemaining <= 0) {
        this.current = bossPhase2 ? 'blood_storm' : this.preEclipseWeather;
        this.bloodEclipseCooldown = 2200 + Math.floor(Math.random() * 600);
        this.timer = 900;
      }
    } else {
      if (--this.bloodEclipseCooldown <= 0) {
        this.preEclipseWeather = this.current === 'blood_eclipse' ? 'ash' : this.current;
        this.current = 'blood_eclipse';
        this.bloodEclipseRemaining = 1050;
      } else if (bossPhase2) {
        this.current = 'blood_storm';
        this.timer = 600;
      } else if (--this.timer <= 0) {
        this.current = this.pickNextWeather(zone, humanity);
        this.timer = 1100 + Math.floor(Math.random() * 650);
      }
    }

    // Target weather parameters
    let targetRain = 0;
    let targetAsh = 0;
    let targetFog = 0;
    let targetCrimson = zone === 4 ? 0.45 : 0;
    let targetBloodEclipse = 0;
    let targetWind = -0.35;

    if (this.current === 'ash') {
      targetAsh = 0.92;
      targetFog = 0.24;
      targetWind = -0.45 + Math.sin(tm * 0.008) * 0.25;
    } else if (this.current === 'rain') {
      targetRain = 0.95;
      targetAsh = 0.15;
      targetFog = 0.48;
      targetWind = -1.75 + Math.sin(tm * 0.014) * 0.45;
    } else if (this.current === 'fog') {
      targetFog = 1.0;
      targetAsh = 0.45;
      targetWind = -0.25;
    } else if (this.current === 'blood_storm') {
      targetRain = 0.85;
      targetAsh = 0.85;
      targetFog = 0.62;
      targetCrimson = 1.0;
      targetWind = -2.25 + Math.sin(tm * 0.02) * 0.55;
    } else if (this.current === 'blood_eclipse') {
      targetRain = 0.35;
      targetAsh = 0.98;
      targetFog = 0.7;
      targetCrimson = 1.0;
      targetBloodEclipse = 1.0;
      targetWind = -1.65 + Math.sin(tm * 0.022) * 0.45;
    }

    // Combat intensifies wind & atmospheric pressure
    const combatTarget = inCombat ? 1 : 0;
    this.combatSmooth += (combatTarget - this.combatSmooth) * 0.04;
    targetWind -= this.combatSmooth * 0.55;

    this.rainLevel += (targetRain - this.rainLevel) * 0.018;
    this.ashLevel += (targetAsh - this.ashLevel) * 0.018;
    this.fogLevel += (targetFog - this.fogLevel) * 0.016;
    this.crimsonLevel += (targetCrimson - this.crimsonLevel) * 0.02;
    this.bloodEclipseLevel += (targetBloodEclipse - this.bloodEclipseLevel) * 0.03;
    this.windX += (targetWind - this.windX) * 0.025;

    // Update Raindrops & ground/platform splashes
    if (this.rainLevel > 0.03) {
      const activeCount = Math.floor(this.raindrops.length * this.rainLevel);
      for (let i = 0; i < activeCount; i++) {
        const d = this.raindrops[i];
        d.x += this.windX * 1.15 - camDeltaX * 0.85;
        d.y += d.speed;

        const worldX = camX + d.x;
        const surfY = getSurfaceY(worldX);

        if (d.y >= surfY) {
          if (Math.random() < 0.48 && this.splashes.length < 70) {
            const crimson = this.crimsonLevel > 0.55;
            this.splashes.push(
              {
                x: d.x,
                y: surfY - 1,
                vx: -0.6 - Math.random() * 0.6,
                vy: -1.1 - Math.random() * 0.8,
                life: 8,
                crimson,
              },
              {
                x: d.x,
                y: surfY - 1,
                vx: 0.6 + Math.random() * 0.6,
                vy: -1.0 - Math.random() * 0.8,
                life: 8,
                crimson,
              }
            );
          }
          d.y = -Math.random() * 30;
          d.x = Math.random() * (CANVAS_W + 140) - 20;
        } else if (d.x < -40) {
          d.x += CANVAS_W + 80;
        } else if (d.x > CANVAS_W + 40) {
          d.x -= CANVAS_W + 80;
        }
      }
    }

    // Update Rain Splashes
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const sp = this.splashes[i];
      sp.x += sp.vx - camDeltaX;
      sp.y += sp.vy;
      sp.vy += 0.24;
      if (--sp.life <= 0) this.splashes.splice(i, 1);
    }

    // Update Ash & Embers
    if (this.ashLevel > 0.03) {
      const activeAsh = Math.floor(this.ashFlakes.length * this.ashLevel);
      for (let i = 0; i < activeAsh; i++) {
        const a = this.ashFlakes[i];
        a.x += this.windX * 0.65 + Math.sin(tm * a.freq + a.phase) * 0.35 - camDeltaX * 0.55;
        a.y += a.vy;
        if (a.y > CANVAS_H + 4) {
          a.y = -4;
          a.x = Math.random() * CANVAS_W;
        }
        if (a.x < -8) a.x += CANVAS_W + 12;
        else if (a.x > CANVAS_W + 8) a.x -= CANVAS_W + 12;
      }
    }

    // Update Layered Fog Banks
    if (this.fogLevel > 0.04) {
      for (const f of this.fogBanks) {
        f.x += (this.windX * 0.35 - f.speed) - camDeltaX * (f.layer === 0 ? 0.45 : 0.72);
        if (f.x + f.w < -40) f.x = CANVAS_W + 30 + Math.random() * 40;
        else if (f.x > CANVAS_W + 60) f.x = -f.w - 20;
      }
    }
  }

  /** Soft background fog drifting behind characters & terrain props */
  public drawBackgroundFog(ctx: CanvasRenderingContext2D, zone: number): void {
    if (this.fogLevel <= 0.04) return;
    const baseRgb =
      this.crimsonLevel > 0.55
        ? '135, 36, 42'
        : zone === 2
          ? '96, 132, 148'
          : zone === 3
            ? '142, 126, 108'
            : zone === 1
              ? '128, 134, 158'
              : '124, 146, 136';

    for (const f of this.fogBanks) {
      if (f.layer !== 0) continue;
      const a = f.alpha * (0.45 + this.fogLevel * 0.95);
      const rx = Math.round(f.x);
      const ry = Math.round(f.y);
      ctx.fillStyle = `rgba(${baseRgb}, ${a.toFixed(3)})`;
      ctx.fillRect(rx, ry, f.w, f.h);
      ctx.fillStyle = `rgba(${baseRgb}, ${(a * 0.6).toFixed(3)})`;
      ctx.fillRect(rx + 10, ry - 3, Math.max(12, f.w - 20), 3);
      ctx.fillRect(rx + 8, ry + f.h, Math.max(12, f.w - 16), 3);
    }
  }

  /** Foreground precipitation, thick fog wisps, and combat visibility shroud */
  public drawForegroundAndVisibility(
    ctx: CanvasRenderingContext2D,
    zone: number,
    playerScreenX: number,
    playerScreenY: number,
    humanity: number,
    bonfireScreenXs: { x: number; y: number }[],
    tm: number
  ): void {
    // 1. Slanted Rain + Splashes
    if (this.rainLevel > 0.03) {
      const count = Math.floor(this.raindrops.length * this.rainLevel);
      const slant = this.windX * 1.4;
      ctx.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        const d = this.raindrops[i];
        const a = d.alpha * this.rainLevel;
        ctx.strokeStyle =
          this.crimsonLevel > 0.55
            ? `rgba(185, 42, 48, ${a.toFixed(3)})`
            : `rgba(155, 178, 204, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(Math.round(d.x), Math.round(d.y));
        ctx.lineTo(Math.round(d.x + slant), Math.round(d.y + d.len));
        ctx.stroke();
      }

      for (const sp of this.splashes) {
        ctx.fillStyle = sp.crimson ? 'rgba(205, 58, 58, 0.65)' : 'rgba(175, 198, 220, 0.6)';
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 1, 1);
      }
    }

    // 2. Ash Flakes & Glowing Embers
    if (this.ashLevel > 0.03) {
      const count = Math.floor(this.ashFlakes.length * this.ashLevel);
      for (let i = 0; i < count; i++) {
        const a = this.ashFlakes[i];
        const flicker = 0.4 + 0.45 * Math.sin(tm * 0.08 + a.phase);
        ctx.globalAlpha = flicker * this.ashLevel;
        if (a.ember) {
          ctx.fillStyle =
            this.crimsonLevel > 0.55
              ? '#e03628'
              : humanity >= 2
                ? '#e6c278'
                : '#df6b26';
        } else {
          ctx.fillStyle = zone === 1 || zone === 2 ? '#9ba2b4' : '#8a8682';
        }
        ctx.fillRect(Math.round(a.x), Math.round(a.y), a.size, a.size);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Foreground Drifting Fog Ribbons
    if (this.fogLevel > 0.08) {
      const fgRgb =
        this.crimsonLevel > 0.55
          ? '120, 28, 34'
          : zone === 2
            ? '90, 124, 140'
            : zone === 3
              ? '132, 114, 96'
              : zone === 1
                ? '118, 126, 150'
                : '112, 134, 124';
      for (const f of this.fogBanks) {
        if (f.layer !== 1) continue;
        const a = f.alpha * this.fogLevel * 1.1;
        const rx = Math.round(f.x);
        const ry = Math.round(f.y);
        ctx.fillStyle = `rgba(${fgRgb}, ${a.toFixed(3)})`;
        ctx.fillRect(rx, ry, f.w, f.h);
        ctx.fillStyle = `rgba(${fgRgb}, ${(a * 0.5).toFixed(3)})`;
        ctx.fillRect(rx + 14, ry - 4, Math.max(10, f.w - 28), 4);
      }
    }

    // 4. Dynamic Combat Visibility Shroud (radial fog/gloom centered on the warrior)
    const innerR = Math.max(
      76,
      148 - this.fogLevel * 54 - this.rainLevel * 18 - this.combatSmooth * 18
    );
    const outerR = Math.max(
      innerR + 70,
      295 - this.fogLevel * 75 - this.combatSmooth * 24
    );
    const edgeAlpha = Math.min(
      0.86,
      0.34 + this.fogLevel * 0.36 + this.rainLevel * 0.16 + this.combatSmooth * 0.1
    );
    const midAlpha = Math.min(0.45, this.fogLevel * 0.28 + this.rainLevel * 0.08);

    const shroudRgb =
      this.crimsonLevel > 0.55
        ? '18, 6, 9'
        : zone === 2
          ? '6, 14, 20'
          : zone === 3
            ? '14, 11, 8'
            : zone === 1
              ? '10, 12, 20'
              : '8, 11, 11';

    const cx = Math.max(0, Math.min(CANVAS_W, playerScreenX));
    const cy = Math.max(0, Math.min(CANVAS_H, playerScreenY - 14));
    const grad = ctx.createRadialGradient(cx, cy, innerR * 0.55, cx, cy, outerR);
    grad.addColorStop(0, `rgba(${shroudRgb}, 0)`);
    grad.addColorStop(0.55, `rgba(${shroudRgb}, ${midAlpha.toFixed(3)})`);
    grad.addColorStop(1, `rgba(${shroudRgb}, ${edgeAlpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 4b. Blood Eclipse Atmospheric Wash & Pulsing Crimson Rim
    if (this.bloodEclipseLevel > 0.03) {
      const pulse = 0.5 + 0.5 * Math.sin(tm * 0.06);
      const washAlpha = this.bloodEclipseLevel * (0.14 + pulse * 0.05);
      ctx.fillStyle = `rgba(128, 12, 20, ${washAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    // 5. Bonfires cut warm amber sanctuaries through the dark weather veil
    for (const b of bonfireScreenXs) {
      if (b.x < -60 || b.x > CANVAS_W + 60) continue;
      const halo = ctx.createRadialGradient(b.x, b.y - 10, 4, b.x, b.y - 10, 56);
      halo.addColorStop(0, 'rgba(245, 145, 50, 0.26)');
      halo.addColorStop(0.5, 'rgba(200, 75, 25, 0.10)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(b.x - 56, b.y - 66, 112, 112);
    }
  }
}
