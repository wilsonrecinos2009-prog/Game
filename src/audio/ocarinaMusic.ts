export type OcarinaThemeId =
  | 'title'
  | 'forest'
  | 'field'
  | 'cathedral'
  | 'catacombs'
  | 'nexus'
  | 'boss';

export type OcarinaNoteId = 'D4' | 'F4' | 'A4' | 'B4' | 'D5';

export interface ThemeMeta {
  id: OcarinaThemeId;
  name: string;
  subtitle: string;
  tempoMs: number;
}

export const OCARINA_THEMES: Record<OcarinaThemeId, ThemeMeta> = {
  title: {
    id: 'title',
    name: 'Obertura del Santuario',
    subtitle: 'Arpa y ocarina serena · Dórico',
    tempoMs: 320,
  },
  forest: {
    id: 'forest',
    name: 'Claro de las Cenizas',
    subtitle: 'Flauta mística del bosque · Mi menor',
    tempoMs: 240,
  },
  field: {
    id: 'field',
    name: 'Colina de las Espadas',
    subtitle: 'Marcha épica de la pradera · Re menor',
    tempoMs: 210,
  },
  cathedral: {
    id: 'cathedral',
    name: 'Catedral Sumergida',
    subtitle: 'Coro sacro y campanas · Frigio',
    tempoMs: 340,
  },
  catacombs: {
    id: 'catacombs',
    name: 'Catacumbas del Reloj',
    subtitle: 'Péndulo sombrío · Do# frigio',
    tempoMs: 260,
  },
  nexus: {
    id: 'nexus',
    name: 'Nexo del Eclipse',
    subtitle: 'Tormenta carmesí · Órgano y ocarina',
    tempoMs: 220,
  },
  boss: {
    id: 'boss',
    name: 'Duelo del Destino',
    subtitle: 'Timbales y metales de combate',
    tempoMs: 175,
  },
};

export const OCARINA_NOTE_FREQS: Record<OcarinaNoteId, { freq: number; label: string; glyph: string }> = {
  D4: { freq: 293.66, label: 'Re', glyph: '▼' },
  F4: { freq: 349.23, label: 'Fa', glyph: '▶' },
  A4: { freq: 440.0, label: 'La', glyph: '▲' },
  B4: { freq: 493.88, label: 'Si', glyph: '◀' },
  D5: { freq: 587.33, label: 'Re5', glyph: '●' },
};

interface StepNote {
  lead?: number;
  leadDur?: number;
  harp?: number;
  bass?: number;
  pad?: number[];
  drum?: 'kick' | 'snare' | 'tick';
}

// MIDI-to-Hz helper
function hz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// D4=62, E4=64, F4=65, G4=67, A4=69, Bb4=70, B4=71, C5=72, D5=74, E5=76, F5=77, G5=79, A5=81
// Bass D2=38, F2=41, G2=43, A2=45, Bb2=46, C3=48, D3=50, E3=52, F3=53, G3=55, A3=57
const THEME_PATTERNS: Record<OcarinaThemeId, StepNote[]> = {
  // Title / Sanctuary: 3/4 waltz harp arpeggio + expressive ocarina (Temple of Time / Title Theme mood)
  title: [
    { lead: hz(69), leadDur: 2.2, harp: hz(50), bass: hz(38), pad: [hz(50), hz(57), hz(62)] },
    { harp: hz(57) },
    { harp: hz(62) },
    { lead: hz(74), leadDur: 1.8, harp: hz(65) },
    { harp: hz(57) },
    { lead: hz(76), leadDur: 1.1, harp: hz(62) },
    { lead: hz(77), leadDur: 2.2, harp: hz(53), bass: hz(41), pad: [hz(53), hz(60), hz(65)] },
    { harp: hz(60) },
    { harp: hz(65) },
    { lead: hz(76), leadDur: 1.5, harp: hz(69) },
    { lead: hz(74), leadDur: 1.1, harp: hz(60) },
    { lead: hz(72), leadDur: 1.1, harp: hz(57) },
    { lead: hz(71), leadDur: 2.2, harp: hz(55), bass: hz(43), pad: [hz(55), hz(62), hz(67)] },
    { harp: hz(62) },
    { harp: hz(67) },
    { lead: hz(69), leadDur: 1.8, harp: hz(71) },
    { harp: hz(62) },
    { lead: hz(67), leadDur: 1.2, harp: hz(59) },
    { lead: hz(69), leadDur: 2.8, harp: hz(57), bass: hz(45), pad: [hz(57), hz(64), hz(69)] },
    { harp: hz(64) },
    { harp: hz(69) },
    { harp: hz(73) },
    { harp: hz(69) },
    { harp: hz(64) },
  ],

  // Bosque de las Cenizas: whimsical mysterious Lost Woods / Kokiri ocarina bounce
  forest: [
    { lead: hz(77), leadDur: 0.7, harp: hz(53), bass: hz(41), drum: 'kick' },
    { lead: hz(81), leadDur: 0.7, harp: hz(60) },
    { lead: hz(83), leadDur: 1.3, harp: hz(65), drum: 'tick' },
    { harp: hz(60) },
    { lead: hz(77), leadDur: 0.7, harp: hz(55), bass: hz(43), drum: 'kick' },
    { lead: hz(81), leadDur: 0.7, harp: hz(62) },
    { lead: hz(83), leadDur: 1.3, harp: hz(67), drum: 'tick' },
    { harp: hz(62) },
    { lead: hz(77), leadDur: 0.65, harp: hz(53), bass: hz(41), drum: 'kick' },
    { lead: hz(81), leadDur: 0.65, harp: hz(60) },
    { lead: hz(83), leadDur: 0.65, harp: hz(65), drum: 'tick' },
    { lead: hz(88), leadDur: 0.85, harp: hz(69) },
    { lead: hz(86), leadDur: 1.3, harp: hz(67), bass: hz(43), drum: 'kick' },
    { harp: hz(62) },
    { lead: hz(83), leadDur: 0.7, harp: hz(59), drum: 'tick' },
    { lead: hz(84), leadDur: 0.7, harp: hz(64) },
    { lead: hz(83), leadDur: 0.9, harp: hz(55), bass: hz(45), drum: 'kick' },
    { lead: hz(79), leadDur: 0.9, harp: hz(62) },
    { lead: hz(76), leadDur: 2.2, harp: hz(57), pad: [hz(57), hz(64), hz(69)], drum: 'tick' },
    { harp: hz(64) },
    { harp: hz(69) },
    { lead: hz(74), leadDur: 0.8, harp: hz(62) },
    { lead: hz(76), leadDur: 1.2, harp: hz(64), drum: 'snare' },
    { harp: hz(59) },
  ],

  // Colina de las Espadas: sweeping heroic Hyrule Field adventure march
  field: [
    { lead: hz(69), leadDur: 1.2, harp: hz(50), bass: hz(38), pad: [hz(50), hz(57), hz(62)], drum: 'kick' },
    { harp: hz(57) },
    { lead: hz(74), leadDur: 0.8, harp: hz(62), drum: 'snare' },
    { lead: hz(76), leadDur: 0.8, harp: hz(65) },
    { lead: hz(77), leadDur: 1.5, harp: hz(53), bass: hz(41), drum: 'kick' },
    { harp: hz(60) },
    { lead: hz(79), leadDur: 0.9, harp: hz(67), drum: 'snare' },
    { lead: hz(81), leadDur: 1.4, harp: hz(69) },
    { lead: hz(79), leadDur: 1.1, harp: hz(55), bass: hz(43), pad: [hz(55), hz(62), hz(67)], drum: 'kick' },
    { lead: hz(77), leadDur: 0.8, harp: hz(62) },
    { lead: hz(76), leadDur: 1.1, harp: hz(64), drum: 'snare' },
    { lead: hz(74), leadDur: 0.8, harp: hz(62) },
    { lead: hz(72), leadDur: 1.4, harp: hz(52), bass: hz(40), drum: 'kick' },
    { harp: hz(60) },
    { lead: hz(74), leadDur: 0.9, harp: hz(64), drum: 'snare' },
    { lead: hz(69), leadDur: 1.8, harp: hz(57), bass: hz(45) },
    { harp: hz(64), drum: 'kick' },
    { lead: hz(70), leadDur: 1.1, harp: hz(58), bass: hz(46), pad: [hz(58), hz(65), hz(70)] },
    { lead: hz(69), leadDur: 1.1, harp: hz(57), drum: 'snare' },
    { lead: hz(67), leadDur: 1.6, harp: hz(55), bass: hz(43) },
    { lead: hz(69), leadDur: 2.0, harp: hz(57), bass: hz(45), drum: 'kick' },
    { harp: hz(61) },
    { harp: hz(64), drum: 'snare' },
    { harp: hz(69), drum: 'snare' },
  ],

  // Catedral Sumergida: reverberant choir pad, crystalline harp, solemn ocarina
  cathedral: [
    { lead: hz(64), leadDur: 2.5, harp: hz(52), bass: hz(40), pad: [hz(52), hz(59), hz(64)] },
    { harp: hz(59) },
    { harp: hz(64) },
    { harp: hz(67) },
    { lead: hz(65), leadDur: 2.4, harp: hz(53), bass: hz(41), pad: [hz(53), hz(60), hz(65)] },
    { harp: hz(60) },
    { lead: hz(67), leadDur: 1.4, harp: hz(67) },
    { lead: hz(69), leadDur: 1.6, harp: hz(64) },
    { lead: hz(71), leadDur: 2.6, harp: hz(59), bass: hz(43), pad: [hz(55), hz(62), hz(67)] },
    { harp: hz(67) },
    { lead: hz(69), leadDur: 1.4, harp: hz(64) },
    { lead: hz(67), leadDur: 1.4, harp: hz(62) },
    { lead: hz(64), leadDur: 3.0, harp: hz(52), bass: hz(40), pad: [hz(52), hz(59), hz(67)] },
    { harp: hz(59) },
    { harp: hz(64) },
    { harp: hz(71) },
  ],

  // Catacumbas del Reloj: eerie clockwork ticks & Shadow Temple Phrygian lament
  catacombs: [
    { lead: hz(61), leadDur: 1.5, harp: hz(49), bass: hz(37), drum: 'tick', pad: [hz(49), hz(56), hz(61)] },
    { drum: 'tick', harp: hz(56) },
    { lead: hz(62), leadDur: 1.0, drum: 'tick', harp: hz(57) },
    { drum: 'tick', harp: hz(56) },
    { lead: hz(64), leadDur: 1.5, bass: hz(40), drum: 'kick', harp: hz(52) },
    { drum: 'tick', harp: hz(59) },
    { lead: hz(62), leadDur: 1.1, drum: 'tick', harp: hz(57) },
    { lead: hz(61), leadDur: 1.2, drum: 'snare', harp: hz(56) },
    { lead: hz(68), leadDur: 1.8, bass: hz(44), drum: 'tick', pad: [hz(56), hz(61), hz(68)] },
    { drum: 'tick', harp: hz(61) },
    { lead: hz(69), leadDur: 1.0, drum: 'tick', harp: hz(64) },
    { lead: hz(68), leadDur: 1.0, drum: 'tick', harp: hz(61) },
    { lead: hz(66), leadDur: 1.4, bass: hz(42), drum: 'kick', harp: hz(54) },
    { lead: hz(64), leadDur: 1.0, drum: 'tick', harp: hz(52) },
    { lead: hz(62), leadDur: 1.0, drum: 'tick', harp: hz(50) },
    { lead: hz(61), leadDur: 2.0, drum: 'snare', harp: hz(49) },
  ],

  // Nexo del Eclipse & Blood Eclipse: Song of Storms / Ganon's Tower stormy 3/4 urgency
  nexus: [
    { lead: hz(62), leadDur: 0.8, bass: hz(38), harp: hz(50), pad: [hz(50), hz(57), hz(62)], drum: 'kick' },
    { lead: hz(65), leadDur: 0.8, harp: hz(57), drum: 'tick' },
    { lead: hz(74), leadDur: 1.8, harp: hz(62), drum: 'snare' },
    { lead: hz(62), leadDur: 0.8, bass: hz(38), harp: hz(50), drum: 'kick' },
    { lead: hz(65), leadDur: 0.8, harp: hz(57), drum: 'tick' },
    { lead: hz(74), leadDur: 1.8, harp: hz(62), drum: 'snare' },
    { lead: hz(76), leadDur: 1.3, bass: hz(41), harp: hz(53), pad: [hz(53), hz(60), hz(65)], drum: 'kick' },
    { lead: hz(77), leadDur: 0.7, harp: hz(60), drum: 'tick' },
    { lead: hz(76), leadDur: 0.7, harp: hz(65), drum: 'snare' },
    { lead: hz(77), leadDur: 0.7, harp: hz(55), bass: hz(43), drum: 'kick' },
    { lead: hz(76), leadDur: 0.7, harp: hz(62), drum: 'tick' },
    { lead: hz(72), leadDur: 0.8, harp: hz(67), drum: 'snare' },
    { lead: hz(69), leadDur: 2.2, bass: hz(45), harp: hz(57), pad: [hz(57), hz(64), hz(69)], drum: 'kick' },
    { harp: hz(64), drum: 'tick' },
    { lead: hz(69), leadDur: 0.9, harp: hz(69), drum: 'snare' },
    { lead: hz(62), leadDur: 0.9, bass: hz(38), harp: hz(50), drum: 'kick' },
    { lead: hz(65), leadDur: 0.8, harp: hz(57), drum: 'tick' },
    { lead: hz(67), leadDur: 0.8, harp: hz(62), drum: 'snare' },
    { lead: hz(69), leadDur: 2.4, bass: hz(45), harp: hz(57), drum: 'kick' },
    { harp: hz(61), drum: 'snare' },
  ],

  // Boss Battle: urgent N64 boss duel with pounding timpani & brassy leaps
  boss: [
    { lead: hz(64), leadDur: 1.0, bass: hz(40), harp: hz(52), pad: [hz(52), hz(59), hz(64)], drum: 'kick' },
    { bass: hz(40), drum: 'tick' },
    { lead: hz(71), leadDur: 0.9, bass: hz(40), harp: hz(59), drum: 'snare' },
    { lead: hz(70), leadDur: 0.9, bass: hz(40), harp: hz(58), drum: 'kick' },
    { lead: hz(69), leadDur: 1.1, bass: hz(45), harp: hz(57), drum: 'kick' },
    { bass: hz(45), drum: 'tick' },
    { lead: hz(67), leadDur: 0.9, bass: hz(43), harp: hz(55), drum: 'snare' },
    { lead: hz(65), leadDur: 0.9, bass: hz(41), harp: hz(53), drum: 'kick' },
    { lead: hz(64), leadDur: 1.0, bass: hz(40), harp: hz(52), pad: [hz(52), hz(58), hz(64)], drum: 'kick' },
    { lead: hz(67), leadDur: 0.8, bass: hz(40), drum: 'tick' },
    { lead: hz(70), leadDur: 1.0, bass: hz(46), harp: hz(58), drum: 'snare' },
    { lead: hz(74), leadDur: 1.0, bass: hz(46), harp: hz(62), drum: 'kick' },
    { lead: hz(76), leadDur: 1.4, bass: hz(40), harp: hz(64), drum: 'kick' },
    { bass: hz(40), drum: 'snare' },
    { lead: hz(75), leadDur: 0.9, bass: hz(39), harp: hz(63), drum: 'snare' },
    { lead: hz(71), leadDur: 1.2, bass: hz(40), harp: hz(59), drum: 'kick' },
  ],
};

export class OcarinaMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private enabled = true;
  private volume = 0.42;
  private currentTheme: OcarinaThemeId = 'title';
  private overrideTheme: OcarinaThemeId | null = null;
  private stepIdx = 0;
  private timerId: number | null = null;
  private muted = false;

  public attachContext(ctx: AudioContext): void {
    if (this.ctx === ctx && this.masterGain) return;
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted || !this.enabled ? 0 : this.volume;

    // Gentle N64 Sacred Hall echo bus
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.28;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;

    const dry = ctx.createGain();
    dry.gain.value = 0.82;
    const wet = ctx.createGain();
    wet.gain.value = 0.36;

    dry.connect(master);
    wet.connect(delay);
    delay.connect(lp);
    lp.connect(feedback);
    feedback.connect(delay);
    lp.connect(master);

    master.connect(ctx.destination);

    this.masterGain = master;
    this.dryBus = dry;
    this.wetBus = wet;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(on: boolean): void {
    this.enabled = on;
    this.syncGain();
    if (on) {
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.syncGain();
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.syncGain();
  }

  public getActiveTheme(): OcarinaThemeId {
    return this.overrideTheme ?? this.currentTheme;
  }

  public getOverrideTheme(): OcarinaThemeId | null {
    return this.overrideTheme;
  }

  public setOverrideTheme(theme: OcarinaThemeId | null): void {
    this.overrideTheme = theme;
    this.stepIdx = 0;
    if (this.enabled) {
      this.restartLoop();
    }
  }

  public setContextTheme(theme: OcarinaThemeId): void {
    if (this.currentTheme === theme) {
      if (this.enabled && this.timerId === null && this.ctx) {
        this.startLoop();
      }
      return;
    }
    this.currentTheme = theme;
    if (!this.overrideTheme) {
      this.stepIdx = 0;
      if (this.enabled) {
        this.restartLoop();
      }
    }
  }

  public ensurePlaying(ctx: AudioContext): void {
    this.attachContext(ctx);
    if (this.enabled && !this.muted && this.timerId === null) {
      this.startLoop();
    }
  }

  public playOcarinaSoloNote(ctx: AudioContext, freq: number, durationSec = 0.55): void {
    this.attachContext(ctx);
    if (this.muted) return;
    this.triggerOcarinaTone(freq, ctx.currentTime, durationSec, 0.38, true);
  }

  private syncGain(): void {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted || !this.enabled ? 0.0001 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  private startLoop(): void {
    if (typeof window === 'undefined' || !this.ctx || !this.enabled) return;
    if (this.timerId !== null) return;
    const theme = this.getActiveTheme();
    const tempo = OCARINA_THEMES[theme].tempoMs;
    this.timerId = window.setInterval(() => this.tick(), tempo);
  }

  private stopLoop(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private restartLoop(): void {
    this.stopLoop();
    if (this.ctx && this.enabled) {
      this.startLoop();
    }
  }

  private tick(): void {
    if (!this.ctx || !this.enabled || this.muted || this.ctx.state !== 'running') return;
    const theme = this.getActiveTheme();
    const pattern = THEME_PATTERNS[theme];
    const step = pattern[this.stepIdx % pattern.length];
    this.stepIdx = (this.stepIdx + 1) % pattern.length;

    const now = this.ctx.currentTime;
    const beatSec = OCARINA_THEMES[theme].tempoMs / 1000;

    if (step.lead) {
      this.triggerOcarinaTone(step.lead, now, (step.leadDur ?? 1) * beatSec, 0.24, false);
    }
    if (step.harp) {
      this.triggerHarpPluck(step.harp, now, beatSec * 1.9);
    }
    if (step.bass) {
      this.triggerWarmBass(step.bass, now, beatSec * 1.95);
    }
    if (step.pad) {
      this.triggerChoirPad(step.pad, now, beatSec * 3.6);
    }
    if (step.drum) {
      this.triggerDrum(step.drum, now);
    }
  }

  private triggerOcarinaTone(
    freq: number,
    now: number,
    dur: number,
    peak: number,
    solo: boolean
  ): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const ctx = this.ctx;

    // Warm breathy ocarina: pure fundamental + soft 2nd harmonic + delayed LFO vibrato
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.985, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.032);
    osc2.frequency.setValueAtTime(freq * 2, now);

    // Subtle vibrato on sustained notes
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.3, now);
    lfoGain.gain.setValueAtTime(0, now);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.011, now + Math.min(0.18, dur * 0.45));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.14;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = solo ? 2900 : 2300;

    const env = ctx.createGain();
    const attack = 0.045;
    const rel = Math.max(now + attack + 0.04, now + dur);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.setTargetAtTime(peak * 0.72, now + attack + 0.04, Math.max(0.05, dur * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, rel);

    osc1.connect(filter);
    osc2.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(env);

    env.connect(this.dryBus);
    env.connect(this.wetBus);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);
    osc1.stop(rel + 0.03);
    osc2.stop(rel + 0.03);
    lfo.stop(rel + 0.03);
  }

  private triggerHarpPluck(freq: number, now: number, dur: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(650, now + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.dryBus);
    env.connect(this.wetBus);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private triggerWarmBass(freq: number, now: number, dur: number): void {
    if (!this.ctx || !this.dryBus) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.dryBus);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  private triggerChoirPad(freqs: number[], now: number, dur: number): void {
    if (!this.ctx || !this.wetBus || !this.dryBus) return;
    const ctx = this.ctx;
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.042, now + Math.min(0.32, dur * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(env);
      env.connect(this.wetBus);
      env.connect(this.dryBus);
      osc.start(now);
      osc.stop(now + dur + 0.04);
    }
  }

  private triggerDrum(kind: 'kick' | 'snare' | 'tick', now: number): void {
    if (!this.ctx || !this.dryBus) return;
    const ctx = this.ctx;
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      env.gain.setValueAtTime(0.22, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(env);
      env.connect(this.dryBus);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'tick') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.035);
      env.gain.setValueAtTime(0.06, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(env);
      env.connect(this.dryBus);
      osc.start(now);
      osc.stop(now + 0.045);
    } else {
      // Soft brush snare
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.07);
      env.gain.setValueAtTime(0.11, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      osc.connect(env);
      env.connect(this.dryBus);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }
}
