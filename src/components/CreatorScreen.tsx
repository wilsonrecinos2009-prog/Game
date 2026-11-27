import { useEffect, useRef, useState } from 'react';
import { Box, Film, Keyboard, Mic, Music, Volume2, VolumeX } from 'lucide-react';
import { ControlBindings, formatKeyLabel } from '../game/controls';
import { drawPlayerSprite, RARITY_WEAPON_COLORS } from '../game/sprites';
import { ClassId, CreatorConfig } from '../game/types';
import { ARMAS, CAPA, CLASES, PELO } from '../game/worldData';

interface CreatorScreenProps {
  config: CreatorConfig;
  controls: ControlBindings;
  hasSave: boolean;
  muted: boolean;
  onChange: (next: CreatorConfig) => void;
  onToggleMute: () => void;
  onOpenControls: () => void;
  onOpenSanctuary3D: () => void;
  onOpenTheater3D: () => void;
  onOpenMusic: () => void;
  onOpenVoiceOracle: () => void;
  onStartNew: () => void;
  onContinueSave: () => void;
}

const ECLIPSE_KEY_ART = '/src/assets/images/eclipse_key_art_1795503658768.jpg';

export function CreatorScreen({
  config,
  controls,
  hasSave,
  muted,
  onChange,
  onToggleMute,
  onOpenControls,
  onOpenSanctuary3D,
  onOpenTheater3D,
  onOpenMusic,
  onOpenVoiceOracle,
  onStartNew,
  onContinueSave,
}: CreatorScreenProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imgError, setImgError] = useState(false);

  const selectedClass = CLASES[config.cls];
  const startWeapon = ARMAS[selectedClass.startWeaponIdx] || ARMAS[0];

  // Live animated pixel-art diorama preview matching the game's forest/eclipse aesthetic
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const embers = Array.from({ length: 14 }, (_, i) => ({
      x: (i * 37) % canvas.width,
      y: (i * 29) % canvas.height,
      speed: 0.25 + (i % 3) * 0.14,
      phase: i * 1.1,
    }));

    let raf = 0;
    let tick = 0;
    const draw = () => {
      tick++;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      // Twilight forest gradient sky
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0d1416');
      grad.addColorStop(0.55, '#1b2827');
      grad.addColorStop(1, '#312629');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Faint stars
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let i = 0; i < 16; i++) {
        ctx.fillRect((i * 43) % W, (i * 19) % 52, 1, 1);
      }

      // Crimson Eclipse behind warrior
      const pulse = Math.sin(tick * 0.04) * 1.5;
      ctx.fillStyle = 'rgba(155, 22, 22, 0.35)';
      ctx.beginPath();
      ctx.arc(W * 0.68, 34, 21 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#070304';
      ctx.beginPath();
      ctx.arc(W * 0.68, 34, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b81d1d';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Distant misty pine silhouettes
      ctx.fillStyle = '#182420';
      for (const tx of [14, 34, 118, 140]) {
        ctx.fillRect(tx, 16, 6, 98);
        ctx.fillRect(tx - 6, 12, 18, 18);
      }
      ctx.fillStyle = '#101815';
      ctx.fillRect(0, 0, W, 12);

      // Textured mossy forest plinth matching in-game turf
      const groundY = 112;
      ctx.fillStyle = '#2c1d16';
      ctx.fillRect(0, groundY + 4, W, H - groundY);
      ctx.fillStyle = '#3c6131';
      ctx.fillRect(0, groundY, W, 4);
      ctx.fillStyle = '#628f49';
      ctx.fillRect(0, groundY, W, 1);
      for (let gx = 4; gx < W; gx += 6) {
        ctx.fillStyle = gx % 12 === 0 ? '#628f49' : '#3c6131';
        ctx.fillRect(gx, groundY - 2, 1, 2);
      }

      // Drifting embers
      for (const e of embers) {
        const ey = ((e.y - tick * e.speed) % H + H) % H;
        const ex = e.x + Math.sin(tick * 0.03 + e.phase) * 2;
        ctx.fillStyle = e.phase > 7 ? '#d96b27' : '#8a8682';
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(tick * 0.06 + e.phase);
        ctx.fillRect(Math.round(ex), Math.round(ey), 1, 1);
      }
      ctx.globalAlpha = 1;

      // Shadowless warrior preview
      const px = Math.round(W * 0.46);
      drawPlayerSprite(
        ctx,
        {
          pelo: config.pelo,
          capa: config.capa,
          cic: config.cic,
          eq: { a: { r: config.cls === 'pen' ? 2 : 1 } },
        },
        px,
        groundY,
        3,
        1,
        0,
        false,
        tick
      );

      // Starting weapon held at idle angle
      const bladeLen = 18 + Math.min(18, startWeapon[1]);
      const bladeW = startWeapon[1] >= 12 ? 3 : 4;
      ctx.save();
      ctx.translate(px + 10, groundY - 20);
      ctx.rotate(0.45 + Math.sin(tick * 0.04) * 0.03);
      ctx.fillStyle = RARITY_WEAPON_COLORS[startWeapon[2]];
      ctx.fillRect(-1, -bladeLen, bladeW, bladeLen);
      ctx.fillStyle = '#5a4a30';
      ctx.fillRect(-4, -3, 10, 3);
      ctx.restore();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [config.pelo, config.capa, config.cic, config.cls, startWeapon]);

  const classList = Object.values(CLASES);

  return (
    <div className="fixed inset-0 z-20 bg-[#0a0808] overflow-y-auto">
      {/* Atmospheric Key Art Backdrop */}
      {!imgError && (
        <div className="fixed inset-0 pointer-events-none">
          <img
            src={ECLIPSE_KEY_ART}
            alt="Eclipse carmesí sobre la colina de las espadas"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0808]/80 via-[#0a0808]/65 to-[#0a0808]/95" />
        </div>
      )}

      {/* Viewport-safe container (never clips top when scrolled or on short screens) */}
      <div className="relative z-10 min-h-full flex flex-col justify-center items-center px-4 py-5 sm:px-6 sm:py-6">
        <div className="w-full max-w-5xl rounded-2xl border border-[#3a2a28]/90 bg-[#120e0e]/88 backdrop-blur-md p-5 sm:p-7 shadow-2xl">
          {/* Header */}
          <header className="flex items-start justify-between gap-4 pb-4 border-b border-[#2b201e]">
            <div>
              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-wide text-[#d42828] leading-tight">
                Eclipse de Hierro
              </h1>
              <p className="text-xs sm:text-sm text-[#a99a8e] mt-1">
                Forja tu guerrero sin sombra y decide el destino del Reloj detenido.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenSanctuary3D}
                className="min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-[#73552d] bg-[#21170e] text-xs font-semibold text-[#f1d9a6] hover:border-[#c2a05a] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
              >
                <Box className="w-4 h-4" />
                <span>Forja 3D</span>
              </button>
              <button
                type="button"
                onClick={onOpenTheater3D}
                className="min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-[#5a2424] bg-[#1e1010] text-xs font-semibold text-[#f2d0d0] hover:border-[#c2a05a] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
              >
                <Film className="w-4 h-4" />
                <span>Teatro 3D</span>
              </button>
              <button
                type="button"
                onClick={onOpenMusic}
                className="min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-[#5a4224] bg-[#19130c] text-xs font-semibold text-[#ebd197] hover:border-[#c2a05a] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
              >
                <Music className="w-4 h-4" />
                <span>Ocarina</span>
              </button>
              <button
                type="button"
                onClick={onOpenVoiceOracle}
                className="min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-[#3a4a5a] bg-[#0e141a] text-xs font-semibold text-[#bfd8ec] hover:border-[#8fb4d0] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#8fb4d0]"
              >
                <Mic className="w-4 h-4" />
                <span>Oráculo Voz</span>
              </button>
              <button
                type="button"
                onClick={onOpenControls}
                className="min-h-[40px] px-3 py-1.5 flex items-center gap-1.5 rounded-lg border border-[#3a2a28] bg-[#1a1413] text-xs font-semibold text-[#d9cfc4] hover:border-[#c2a05a] whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
              >
                <Keyboard className="w-4 h-4" />
                <span>Controles</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#3a2a28] bg-[#1a1413] text-[#d9cfc4] hover:border-[#c2a05a] transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* Main Split: Whitespace & Hairline Dividers (No Nested Box Clutter) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-5 items-stretch">
            {/* Left Column: Warrior Identity & Live Diorama */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4 lg:pr-6 lg:border-r lg:border-[#2b201e]">
              <div>
                <label
                  htmlFor="warrior-name"
                  className="block text-xs font-medium text-[#9e8d82] mb-1.5"
                >
                  Nombre del guerrero
                </label>
                <input
                  id="warrior-name"
                  type="text"
                  maxLength={16}
                  placeholder="¿Cómo te recordarán las cenizas?"
                  value={config.nom}
                  onChange={(e) => onChange({ ...config, nom: e.target.value })}
                  className="w-full min-h-[40px] rounded-lg border border-[#3a2a28] bg-[#0b0909]/90 px-3 py-2 text-sm text-[#efe7dd] placeholder:text-[#6e6058] focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
                />
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-row gap-4 items-center sm:items-start">
                <div className="shrink-0 flex flex-col items-center gap-1.5">
                  <canvas
                    ref={previewCanvasRef}
                    width={156}
                    height={132}
                    className="w-[156px] h-[132px] rounded-lg border border-[#3a2a28] pixelated shadow-lg"
                  />
                  <span className="font-mono text-[11px] text-[#9e8d82] truncate max-w-[156px]">
                    {startWeapon[0]}
                  </span>
                </div>

                <div className="w-full space-y-3">
                  <div>
                    <p className="text-xs font-medium text-[#9e8d82] mb-1.5">Cabello</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PELO.map(([label, hex], idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => onChange({ ...config, pelo: idx })}
                          className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                            config.pelo === idx
                              ? 'border-[#c2a05a] bg-[#2a2214] text-[#f5e7c8]'
                              : 'border-[#332624] bg-[#161111]/80 text-[#b8aca2] hover:border-[#6e4a44]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-xs border border-black/50 shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#9e8d82] mb-1.5">Capa</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CAPA.map(([label, hex], idx) => (
                        <button
                          key={label}
                          type="button"
                          onClick={() => onChange({ ...config, capa: idx })}
                          className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                            config.capa === idx
                              ? 'border-[#c2a05a] bg-[#2a2214] text-[#f5e7c8]'
                              : 'border-[#332624] bg-[#161111]/80 text-[#b8aca2] hover:border-[#6e4a44]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-xs border border-black/50 shrink-0"
                            style={{ backgroundColor: hex }}
                          />
                          <span className="truncate">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#9e8d82] mb-1.5">Marca de batalla</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChange({ ...config, cic: true })}
                        className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
                          config.cic
                            ? 'border-[#c2a05a] bg-[#2a2214] text-[#f5e7c8]'
                            : 'border-[#332624] bg-[#161111]/80 text-[#b8aca2] hover:border-[#6e4a44]'
                        }`}
                      >
                        Con cicatriz
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange({ ...config, cic: false })}
                        className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
                          !config.cic
                            ? 'border-[#c2a05a] bg-[#2a2214] text-[#f5e7c8]'
                            : 'border-[#332624] bg-[#161111]/80 text-[#b8aca2] hover:border-[#6e4a44]'
                        }`}
                      >
                        Sin cicatriz
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Class Selection & Primary Action */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#9e8d82]">Origen y estilo de combate</p>
                <div className="divide-y divide-[#2b201e] rounded-xl border border-[#332624] bg-[#0b0909]/80 overflow-hidden">
                  {classList.map((cls) => {
                    const selected = config.cls === cls.id;
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => onChange({ ...config, cls: cls.id as ClassId })}
                        className={`w-full text-left px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a] ${
                          selected
                            ? 'bg-[#241a13]/90'
                            : 'bg-transparent hover:bg-[#191312]/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span
                            className={`font-display text-base font-bold ${
                              selected ? 'text-[#f2dbb0]' : 'text-[#e8dfd5]'
                            }`}
                          >
                            {cls.name}
                          </span>
                          <span className="font-mono tabular-nums text-xs text-[#c2a05a]">
                            HP {cls.hp} · FUE {cls.str} · DEF {cls.def}
                          </span>
                        </div>
                        <p className="text-xs text-[#a99a8e] leading-relaxed mt-1">
                          {cls.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onStartNew}
                  className="flex-1 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#a31616] hover:bg-[#c01d1d] text-[#faf5f0] font-display font-bold text-base tracking-wide whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
                >
                  Comenzar la Caza
                </button>

                {hasSave && (
                  <button
                    type="button"
                    onClick={onContinueSave}
                    className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#c2a05a]/70 bg-[#221a11] hover:bg-[#2f2417] text-[#f1ddb5] font-display font-bold text-sm whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-[#c2a05a]"
                  >
                    Continuar Partida
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Quiet Footer Controls */}
          <footer className="mt-5 pt-3.5 border-t border-[#2b201e] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#8a7a70]">
            <span>
              Mover: {formatKeyLabel(controls.moveLeft)} / {formatKeyLabel(controls.moveRight)} · Saltar: {formatKeyLabel(controls.jump)} · Atacar: {formatKeyLabel(controls.attack)} · Parry: {formatKeyLabel(controls.parry)} · Dash: {formatKeyLabel(controls.dash)} · Poción: {formatKeyLabel(controls.potion)} · Usar: {formatKeyLabel(controls.interact)}
            </span>
            <span>
              Menús: {formatKeyLabel(controls.menuInv)} (Mochila) · {formatKeyLabel(controls.menuSkills)} (Habilidades) · {formatKeyLabel(controls.menuCodex)} (Códice) · {formatKeyLabel(controls.pause)} (Pausa)
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
