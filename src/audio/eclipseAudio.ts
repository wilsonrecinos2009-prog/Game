import {
  OCARINA_NOTE_FREQS,
  OcarinaMusicPlayer,
  OcarinaNoteId,
  OcarinaThemeId,
} from './ocarinaMusic';

class EclipseAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicDucked = false;
  private sfxVolume = 1.0;
  private music = new OcarinaMusicPlayer();

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.music.ensurePlaying(this.ctx);
    }
    if (this.muted) return null;
    return this.ctx;
  }

  public unlockMusic(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.music.ensurePlaying(this.ctx);
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.music.setMuted(m || this.musicDucked);
  }

  public setMusicDucked(ducked: boolean): void {
    this.musicDucked = ducked;
    this.music.setMuted(this.muted || this.musicDucked);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.music.isEnabled();
  }

  public setMusicEnabled(on: boolean): void {
    this.music.setEnabled(on);
    if (on) this.unlockMusic();
  }

  public getMusicVolume(): number {
    return this.music.getVolume();
  }

  public setMusicVolume(v: number): void {
    this.music.setVolume(v);
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
  }

  public setMusicContext(theme: OcarinaThemeId): void {
    this.music.setContextTheme(theme);
  }

  public getActiveMusicTheme(): OcarinaThemeId {
    return this.music.getActiveTheme();
  }

  public getOverrideMusicTheme(): OcarinaThemeId | null {
    return this.music.getOverrideTheme();
  }

  public setOverrideMusicTheme(theme: OcarinaThemeId | null): void {
    this.music.setOverrideTheme(theme);
  }

  private vol(v: number): number {
    return Math.max(0.0002, v * this.sfxVolume);
  }

  public playOcarinaNote(noteId: OcarinaNoteId): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const def = OCARINA_NOTE_FREQS[noteId];
    this.music.playOcarinaSoloNote(ctx, def.freq, 0.58);
  }

  // Iconic N64-style solved melody / secret discovery fanfare
  public playSacredMelodySolved(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const notes = [587.33, 554.37, 493.88, 440, 415.3, 523.25, 659.25, 880];
    notes.forEach((f, idx) => {
      const t = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx >= 5 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(this.vol(idx === notes.length - 1 ? 0.13 : 0.09), t);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + (idx === notes.length - 1 ? 0.55 : 0.2));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playSwing(heavy = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 180 : 280, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 52 : 90, now + (heavy ? 0.16 : 0.09));

    gain.gain.setValueAtTime(this.vol(heavy ? 0.12 : 0.08), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.17 : 0.1));

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playHit(crit = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = crit ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(crit ? 220 : 150, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

    gain.gain.setValueAtTime(this.vol(crit ? 0.14 : 0.09), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    if (crit) {
      const ring = ctx.createOscillator();
      const rg = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(980, now);
      ring.frequency.exponentialRampToValueAtTime(620, now + 0.16);
      rg.gain.setValueAtTime(this.vol(0.08), now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      ring.connect(rg);
      rg.connect(ctx.destination);
      ring.start(now);
      ring.stop(now + 0.18);
    }
  }

  public playParry(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (const freq of [1180, 1760]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.35);
      gain.gain.setValueAtTime(this.vol(0.11), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
    }

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    sg.gain.setValueAtTime(this.vol(0.16), now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.24);
  }

  public playBlock(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.09);
    gain.gain.setValueAtTime(this.vol(0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playDash(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
    gain.gain.setValueAtTime(this.vol(0.06), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playHurt(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(this.vol(0.14), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playKill(isBoss = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isBoss ? 110 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 28 : 42, now + (isBoss ? 0.5 : 0.18));
    gain.gain.setValueAtTime(this.vol(isBoss ? 0.22 : 0.11), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.52 : 0.19));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (isBoss ? 0.54 : 0.2));
  }

  public playPotion(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    // Fairy-fountain style shimmering arpeggio
    const notes = [587.33, 698.46, 880, 1174.66];
    notes.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(this.vol(0.07), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    });
  }

  public playBonfire(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    // Ocarina & harp sanctuary cadence (D - F# - A - D5)
    const notes = [293.66, 369.99, 440, 587.33];
    notes.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(this.vol(0.085), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  public playLevelUp(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    // Nostalgic N64 treasure / item fanfare arpeggio
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(this.vol(idx === 3 ? 0.11 : 0.08), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (idx === 3 ? 0.55 : 0.24));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  public playBossPhase(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(54, now + 0.55);
    gain.gain.setValueAtTime(this.vol(0.16), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  public playStigmaSurge(frenzy = false): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = frenzy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(frenzy ? 72 : 58, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    gain.gain.setValueAtTime(this.vol(frenzy ? 0.14 : 0.1), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
  }

  public playSwordClash(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    for (const [f0, f1, dur, vol] of [
      [1480, 1210, 0.55, 0.11],
      [2140, 1890, 0.45, 0.08],
      [620, 480, 0.5, 0.09],
    ] as [number, number, number, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.28);
    sg.gain.setValueAtTime(this.vol(0.18), now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.31);
  }

  public playClashWin(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1520, now + 0.16);
    gain.gain.setValueAtTime(this.vol(0.12), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playUnblockableAlert(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f0, f1, dur, vol] of [
      [520, 960, 0.16, 0.1],
      [190, 95, 0.22, 0.12],
    ] as [number, number, number, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
  }

  public playPostureBreak(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f0, f1, dur, vol, type] of [
      [880, 420, 0.28, 0.13, 'triangle'],
      [1340, 990, 0.36, 0.09, 'sine'],
      [115, 38, 0.3, 0.18, 'sawtooth'],
    ] as [number, number, number, number, OscillatorType][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
  }

  public playExecution(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const stages: [number, number, number, number, OscillatorType, number][] = [
      [0, 320, 52, 0.18, 'sawtooth', 0.18],
      [0.08, 110, 28, 0.42, 'triangle', 0.22],
      [0.12, 1280, 440, 0.26, 'sine', 0.09],
    ];
    for (const [delay, f0, f1, dur, type, vol] of stages) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      gain.gain.setValueAtTime(this.vol(vol), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  }

  public playRallyHeal(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    gain.gain.setValueAtTime(this.vol(0.06), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSecretWall(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    // Ocarina of Time classic secret discovery chime!
    const notes = [140, 783.99, 739.99, 622.25, 440, 415.3, 659.25, 830.61, 1046.5];
    notes.forEach((f, idx) => {
      const t = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      if (idx === 0) osc.frequency.exponentialRampToValueAtTime(42, t + 0.25);
      gain.gain.setValueAtTime(this.vol(idx === 0 ? 0.13 : 0.085), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === notes.length - 1 ? 0.45 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  public playBossIntro(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const freq of [65.41, 98.0, 130.81]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.85);
      gain.gain.setValueAtTime(this.vol(0.06), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.92);
    }
  }

  public playBloodEclipse(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const tones: [number, number, number, OscillatorType, number][] = [
      [55, 44, 1.15, 'sawtooth', 0.09],
      [110, 104, 1.0, 'triangle', 0.08],
      [440, 293.66, 0.75, 'sine', 0.07],
    ];
    for (const [f0, f1, dur, type, vol] of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  public playCovenant(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    // Sacred Ocarina harp chord resolution
    const notes = [220, 329.63, 440, 587.33, 659.25];
    notes.forEach((f, idx) => {
      const t = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx <= 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(this.vol(0.085), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public playAmbushHorn(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f0, f1, type, vol] of [
      [146.83, 138.59, 'sawtooth', 0.11],
      [220, 207.65, 'triangle', 0.09],
    ] as [number, number, OscillatorType, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.65);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
    }
  }

  public playCinematicChord(tone: 'ominous' | 'cathedral' | 'eclipse' = 'ominous'): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs =
      tone === 'cathedral'
        ? [130.81, 196.0, 246.94, 311.13]
        : tone === 'eclipse'
          ? [65.41, 98.0, 146.83, 207.65]
          : [73.42, 110.0, 164.81, 220.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.99, now + 1.5);
      gain.gain.setValueAtTime(this.vol(idx === 0 ? 0.06 : 0.05), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.58);
    });
  }

  public playPogoClang(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f0, f1, type, vol] of [
      [540, 960, 'triangle', 0.11],
      [1120, 1540, 'sine', 0.07],
    ] as [number, number, OscillatorType, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.12);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  }

  public playSuddenComboGlint(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [f0, f1, dur, vol] of [
      [920, 1860, 0.11, 0.09],
      [240, 140, 0.14, 0.08],
    ] as [number, number, number, number][]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      gain.gain.setValueAtTime(this.vol(vol), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.02);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }
  }
}

export const eclipseAudio = new EclipseAudio();
