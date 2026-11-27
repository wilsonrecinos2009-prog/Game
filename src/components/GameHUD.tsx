import { Box, Mic, Music, Pause, Volume2, VolumeX } from 'lucide-react';
import { ControlActionId, ControlBindings, formatKeyLabel } from '../game/controls';
import { HudState, MenuTab } from '../game/types';

const GLITCH_GLYPHS = '░▒▓█╬¥§∆‡†';

function glitchRevealText(text: string, progress: number): string {
  if (progress >= 0.34) return text;
  const settled = Math.floor((progress / 0.34) * text.length);
  return text
    .split('')
    .map((ch, idx) => {
      if (ch === ' ' || idx < settled) return ch;
      const gIdx = Math.abs(Math.floor(progress * 100 + idx * 7)) % GLITCH_GLYPHS.length;
      return GLITCH_GLYPHS[gIdx];
    })
    .join('');
}

interface GameHUDProps {
  hud: HudState;
  controls: ControlBindings;
  muted: boolean;
  onOpenMenu: (tab: MenuTab) => void;
  onOpenSanctuary3D: () => void;
  onOpenMusic: () => void;
  onOpenVoiceOracle: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onSkillClick: (idx: number) => void;
  onTouchKey: (key: string, down: boolean) => void;
  onTouchAction: (action: 'attack' | 'dash' | 'guard' | 'potion' | 'interact') => void;
}

export function GameHUD({
  hud,
  controls,
  muted,
  onOpenMenu,
  onOpenSanctuary3D,
  onOpenMusic,
  onOpenVoiceOracle,
  onToggleMute,
  onPause,
  onSkillClick,
  onTouchKey,
  onTouchAction,
}: GameHUDProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.mhp)) * 100));
  const rallyPct = Math.max(
    hpPct,
    Math.min(100, ((hud.hp + hud.rallyHp) / Math.max(1, hud.mhp)) * 100)
  );
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpNext)) * 100));
  const canInteract = Boolean(hud.nearBonfire || hud.nearChest || hud.nearNpc || hud.nearLore || hud.nearAltar);

  const styleColor =
    hud.styleRank === 'ECLIPSE'
      ? 'text-[#ff5252]'
      : hud.styleRank === 'S'
        ? 'text-[#ffd060]'
        : hud.styleRank === 'A'
          ? 'text-[#e08b4a]'
          : hud.styleRank === 'B'
            ? 'text-[#8fb4d0]'
            : 'text-[#bfb2a6]';

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-10 pointer-events-none p-2.5 sm:p-4 flex items-start justify-between gap-3">
        {/* Left: Player Telemetry & Skills */}
        <div className="pointer-events-auto flex flex-col gap-2 max-w-[300px] sm:max-w-[340px]">
          <div className="rounded-xl border border-[#3a2a28]/80 bg-[#0e0b0b]/85 backdrop-blur-sm px-3 py-2.5">
            <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
              <span className="font-display font-bold text-[#efe7dd] truncate">
                {hud.nom}
              </span>
              <span className="font-mono tabular-nums text-[#c2a05a] shrink-0">
                Nv {hud.lv} · {hud.oro} Oro
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="text-[#d9cfc4]">Vida</span>
                <span className="text-[#f5e5e5]">
                  {hud.hp}/{hud.mhp}
                  {hud.rallyHp > 0 ? (
                    <span className="text-[#d98a36]"> (+{hud.rallyHp})</span>
                  ) : null}
                </span>
              </div>
              <div className="relative h-2.5 rounded-sm bg-[#241313] border border-[#3a2222] overflow-hidden">
                {hud.rallyHp > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[#d98a36]/75 transition-all duration-100"
                    style={{ width: `${rallyPct}%` }}
                  />
                )}
                <div
                  className="relative h-full bg-gradient-to-b from-[#d93636] to-[#8a1010] transition-all duration-100"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              <div className="grid grid-cols-12 gap-1.5 items-center pt-0.5">
                <div className="col-span-7 h-1.5 rounded-sm bg-[#231b10] overflow-hidden" title={`Furia: ${hud.fu}/100`}>
                  <div
                    className="h-full bg-[#d8a74a] transition-all duration-100"
                    style={{ width: `${hud.fu}%` }}
                  />
                </div>
                <div className="col-span-3 h-1.5 rounded-sm bg-[#16202b] overflow-hidden" title="Dash">
                  <div
                    className="h-full bg-[#6bb5d8] transition-all duration-75"
                    style={{ width: `${Math.round(hud.dashReadyRatio * 100)}%` }}
                  />
                </div>
                <div className="col-span-2 h-1.5 rounded-sm bg-[#18222a] overflow-hidden" title="Experiencia">
                  <div className="h-full bg-[#9fc4e0]" style={{ width: `${xpPct}%` }} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-[#9e8d82] mt-1.5">
              <span className="truncate">
                {hud.zoneName} ·{' '}
                <span className={hud.bloodEclipseActive ? 'text-[#ff7a84] font-semibold' : ''}>
                  {hud.weatherLabel}
                </span>
              </span>
              <span className="font-mono tabular-nums text-[#e8b4b4] shrink-0">Pociones: {hud.pot}</span>
            </div>

            {hud.bloodEclipseActive && (
              <div className="mt-1 px-2 py-1 rounded border border-[#7c1822] bg-[#2a0a0e]/90 flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
                <span className="text-[#ff8a92] font-semibold">Enemigos +Vel / +Agresión</span>
                <span className="text-[#ffd060] font-semibold">+75% XP</span>
              </div>
            )}

            {hud.activeCovenant && (
              <div className="mt-1 pt-1 border-t border-[#261c1a] flex items-center justify-between gap-2 text-[10px] font-mono text-[#c9b282]">
                <span className="truncate font-semibold">{hud.activeCovenant.name}</span>
                <span className="truncate text-[#9e8d82]">· {hud.activeCovenant.boon}</span>
              </div>
            )}

            {hud.activeBlessing && (
              <div className="mt-1 pt-1 border-t border-[#261c1a] space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-[#ffd060] font-semibold truncate">
                    {hud.activeBlessing.name}
                  </span>
                  <span className="text-[#d9cfc4] tabular-nums shrink-0">
                    {hud.activeBlessing.remainingSec}s
                  </span>
                </div>
                <div className="h-1 rounded-sm bg-[#1e1710] overflow-hidden">
                  <div
                    className="h-full bg-[#c2a05a] transition-all duration-150"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (hud.activeBlessing.remainingSec /
                            Math.max(1, hud.activeBlessing.totalSec)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums mt-1 pt-1 border-t border-[#261c1a]">
              <span className="text-[#a8988d]">
                Estilo{' '}
                <span className={`font-display font-bold tracking-wider ${styleColor}`}>
                  {hud.styleRank}
                </span>
              </span>
              <span className="text-[#d8a74a]">
                {hud.styleFuryBonusPct > 0
                  ? `+${hud.styleFuryBonusPct}% Furia`
                  : hud.equippedRelics.length > 0
                    ? `Reliquias ${hud.equippedRelics.length}/2`
                    : 'Combate táctico'}
              </span>
            </div>

            {/* Estigma del Eclipse corruption meter */}
            {hud.stigma > 0 && (
              <div className="mt-1.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums">
                  <span className={hud.stigma >= 85 ? 'text-[#ff5252] font-semibold' : 'text-[#d96a74]'}>
                    {hud.stigmaTierName}
                  </span>
                  <span className="text-[#f0c090]">
                    {hud.stigma}%{hud.stigmaAtkBonusPct > 0 ? ` · +${hud.stigmaAtkBonusPct}% ATQ` : ''}
                  </span>
                </div>
                <div className="h-1.5 rounded-sm bg-[#220d11] overflow-hidden">
                  <div
                    className={`h-full transition-all duration-100 ${
                      hud.stigma >= 85
                        ? 'bg-gradient-to-r from-[#b81624] to-[#ff3b3b]'
                        : 'bg-gradient-to-r from-[#6e1222] to-[#c92232]'
                    }`}
                    style={{ width: `${Math.min(100, hud.stigma)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Subtle world progress indicator */}
            <div className="mt-1.5 h-1 rounded-full bg-[#1e1717] overflow-hidden" title="Progreso hacia el Nexo del Eclipse">
              <div
                className="h-full bg-[#a31616] transition-all duration-150"
                style={{ width: `${Math.round(hud.worldProgress * 100)}%` }}
              />
            </div>

            {hud.stigmaAlert && (
              <p className="text-[11px] font-semibold text-[#e04a3a] mt-1">
                El Estigma arde cerca del peligro
              </p>
            )}
          </div>

          {hud.activeSkills.length > 0 && (
            <div className="hidden sm:flex flex-col gap-1">
              {hud.activeSkills.map((s, idx) => {
                const ready = hud.fu >= (s.fury || 0);
                const skillActionId = `skill${idx + 1}` as ControlActionId;
                const keyLabel = formatKeyLabel(controls[skillActionId] || String(idx + 1));
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSkillClick(idx)}
                    disabled={!ready}
                    className={`text-left px-2.5 py-1 rounded-md border text-xs font-mono whitespace-nowrap transition-colors ${
                      ready
                        ? 'border-[#5a4224] bg-[#19130c]/90 text-[#ebd197] hover:border-[#c2a05a]'
                        : 'border-[#2c2120] bg-[#100d0d]/80 text-[#6e6058]'
                    }`}
                  >
                    [{keyLabel}] {s.name} · {s.fury} Furia
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Center Message */}
        {hud.message && (
          <div className="hidden md:block rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/90 px-4 py-1.5 text-xs text-[#f2e8dc] max-w-md text-center">
            {hud.message}
          </div>
        )}

        {/* Right: Quick Menus */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => onOpenMenu('inv')}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/85 hover:border-[#a31616] text-xs font-semibold text-[#d9cfc4] whitespace-nowrap transition-colors"
          >
            Mochila ({formatKeyLabel(controls.menuInv)})
          </button>

          <button
            type="button"
            onClick={() => onOpenMenu('sk')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
              hud.pts > 0
                ? 'border-[#c2a05a] bg-[#2a2012]/90 text-[#f8e6bd]'
                : 'border-[#3a2a28] bg-[#0e0b0b]/85 text-[#d9cfc4] hover:border-[#a31616]'
            }`}
          >
            Habilidades ({formatKeyLabel(controls.menuSkills)}){hud.pts > 0 ? ` · +${hud.pts}` : ''}
          </button>

          <button
            type="button"
            onClick={() => onOpenMenu('codex')}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/85 hover:border-[#c2a05a] text-xs font-semibold text-[#d9cfc4] whitespace-nowrap transition-colors"
          >
            Códice ({formatKeyLabel(controls.menuCodex)})
          </button>

          <button
            type="button"
            onClick={() => onOpenMenu('controls')}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/85 hover:border-[#c2a05a] text-xs font-semibold text-[#d9cfc4] whitespace-nowrap transition-colors"
          >
            Controles
          </button>

          <button
            type="button"
            onClick={onOpenSanctuary3D}
            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#73552d] bg-[#1e150d]/90 hover:border-[#c2a05a] text-xs font-semibold text-[#f1d9a6] flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Santuario 3D</span>
          </button>

          {hud.nearBonfire && (
            <button
              type="button"
              onClick={() => onOpenMenu('shop')}
              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#c2a05a] bg-[#2b1e10]/90 hover:bg-[#3b2814] text-xs font-semibold text-[#ffd890] whitespace-nowrap transition-colors"
            >
              Herrero
            </button>
          )}

          <button
            type="button"
            onClick={onOpenMusic}
            aria-label="Ocarina y música"
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#5a4224] bg-[#19130c]/90 hover:border-[#c2a05a] text-xs font-semibold text-[#ebd197] flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Music className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ocarina</span>
          </button>

          <button
            type="button"
            onClick={onOpenVoiceOracle}
            aria-label="Oráculo de voz en vivo"
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#3a4a5a] bg-[#0e141a]/90 hover:border-[#8fb4d0] text-xs font-semibold text-[#bfd8ec] flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Oráculo</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/85 hover:border-[#a31616] text-[#d9cfc4] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pausar juego"
            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#3a2a28] bg-[#0e0b0b]/85 hover:border-[#a31616] text-xs font-semibold text-[#d9cfc4] flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            <Pause className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pausa</span>
          </button>
        </div>
      </header>

      {/* Boss Cinematic Intro Banner with Glitch Effect */}
      {hud.bossIntro && (() => {
        const gActive = Boolean(hud.bossIntro.glitchActive);
        const gProg = hud.bossIntro.glitchProgress ?? 1;
        const displayName = gActive ? glitchRevealText(hud.bossIntro.name, gProg) : hud.bossIntro.name;
        return (
          <div className="fixed top-24 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center px-6 py-3.5 bg-gradient-to-r from-transparent via-[#0e0707]/92 to-transparent border-y border-[#c2a05a]/45 min-w-[280px] sm:min-w-[440px]">
            <p className="text-[11px] font-mono tracking-[0.22em] uppercase text-[#c2a05a]">
              {hud.bossIntro.isMini ? 'Guardia del Eclipse' : 'Presencia Mayor'}
            </p>
            <h2
              data-text={displayName}
              className={`boss-glitch font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f5e5dc] mt-0.5 ${
                gActive ? 'boss-glitch--active' : ''
              }`}
            >
              {displayName}
            </h2>
            <p className="text-xs text-[#cbb8ac] mt-0.5">{hud.bossIntro.subtitle}</p>
            {hud.bossIntro.quote && (
              <p className="text-[11px] italic text-[#9e8d82] mt-1 max-w-sm mx-auto">
                «{hud.bossIntro.quote}»
              </p>
            )}
          </div>
        );
      })()}

      {/* Dynamic Ambush Wave Tracker */}
      {hud.activeAmbush && !hud.bossIntro && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none text-center px-4 py-1.5 rounded-md border border-[#8c2626]/75 bg-[#160909]/92">
          <p className="font-display text-xs font-bold tracking-wide text-[#f2c8c8]">
            {hud.activeAmbush.title}
          </p>
          <p className="text-[10px] font-mono tabular-nums text-[#d8a74a]">
            Oleada {hud.activeAmbush.wave}/{hud.activeAmbush.totalWaves} · Restantes: {hud.activeAmbush.remaining}
          </p>
        </div>
      )}

      {/* Execution Prompt */}
      {hud.canExecute && !hud.bossIntro && !hud.activeAmbush && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-10 pointer-events-none px-4 py-1.5 rounded-md border border-[#d8a74a]/70 bg-[#1a0b0b]/90 text-xs font-display font-bold tracking-wide text-[#ffd88a]">
          Postura rota — Pulsa Atacar para Ejecución
        </div>
      )}

      {/* Dynamic Ruin Speech Subtitle (NPC whispers & Boss combat barks) */}
      {hud.ruinSpeech && !hud.bossIntro && !hud.dead && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-10 pointer-events-none w-[min(90vw,520px)] text-center transition-all duration-150 ${
            hud.boss ? 'bottom-28 sm:bottom-28' : 'bottom-20 sm:bottom-6'
          }`}
        >
          <div
            className={`rounded-xl border px-4 py-2.5 bg-[#0d0909]/92 backdrop-blur-sm shadow-lg ${
              hud.ruinSpeech.tone === 'crimson'
                ? 'border-[#7c1d24]/80'
                : hud.ruinSpeech.tone === 'gold'
                  ? 'border-[#8a6a32]/80'
                  : 'border-[#3a2a28]/85'
            }`}
          >
            <div className="flex items-center justify-center gap-2 text-[11px] font-mono">
              <span
                className={`font-semibold ${
                  hud.ruinSpeech.tone === 'crimson'
                    ? 'text-[#ff7a84]'
                    : hud.ruinSpeech.tone === 'gold'
                      ? 'text-[#ffd060]'
                      : 'text-[#c2a05a]'
                }`}
              >
                {hud.ruinSpeech.speaker}
              </span>
              {hud.ruinSpeech.role && (
                <>
                  <span className="text-[#6f6057]" aria-hidden="true">·</span>
                  <span className="text-[#9e8d82] truncate max-w-[220px]">
                    {hud.ruinSpeech.role}
                  </span>
                </>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#efe7dd] leading-snug mt-1">
              {hud.ruinSpeech.text}
            </p>
          </div>
        </div>
      )}

      {/* Boss / Mini-Boss Integrity & Posture Bar */}
      {hud.boss && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(92vw,460px)] pointer-events-none">
          <div
            className={`rounded-lg border px-3.5 py-2 bg-[#0e0808]/90 ${
              hud.boss.isMini ? 'border-[#c2a05a]/60' : 'border-[#5a1a1a]'
            }`}
          >
            <div className="flex items-center justify-between text-xs mb-1 gap-2">
              <span className="font-display font-bold text-[#f2d0d0] truncate">
                {hud.boss.name}
                {hud.boss.phaseLabel ? ` · ${hud.boss.phaseLabel}` : hud.boss.phase2 ? ' · Forma Desatada' : ''}
              </span>
              <span className="font-mono tabular-nums text-[#e5a3a3]">
                {hud.boss.hp} / {hud.boss.mhp}
              </span>
            </div>
            <div className="h-2.5 rounded-sm bg-[#220a0a] overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.boss.isMini
                    ? 'bg-gradient-to-r from-[#8c6b2a] to-[#c2a05a]'
                    : 'bg-gradient-to-r from-[#8a1010] to-[#d92626]'
                }`}
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.mhp) * 100))}%`,
                }}
              />
            </div>
            <div className="mt-1.5 space-y-0.5">
              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                <span className={hud.boss.broken ? 'text-[#ffd060] font-semibold' : 'text-[#b89f80]'}>
                  {hud.boss.broken ? 'Postura ROTA — ¡Ejecución!' : 'Postura'}
                </span>
                <span className="text-[#d9ba86]">
                  {hud.boss.posture} / {hud.boss.maxPosture}
                </span>
              </div>
              <div className="h-1.5 rounded-sm bg-[#1f160c] overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    hud.boss.broken
                      ? 'bg-[#ff4040]'
                      : 'bg-gradient-to-r from-[#b87a24] to-[#ffd060]'
                  }`}
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hud.boss.posture / Math.max(1, hud.boss.maxPosture)) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {hud.dead && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 pointer-events-none">
          <div className="text-center px-6 py-4">
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-widest text-[#b81818]">
              HAS CAÍDO
            </h2>
            <p className="text-sm text-[#c7b9ae] mt-2">
              Renaciendo en la última hoguera...
            </p>
          </div>
        </div>
      )}

      {/* Touch Controls */}
      <div className="fixed inset-x-0 bottom-3 z-10 pointer-events-none px-4 hidden [@media(pointer:coarse)]:flex items-end justify-between">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onPointerDown={() => onTouchKey('l', true)}
            onPointerUp={() => onTouchKey('l', false)}
            onPointerCancel={() => onTouchKey('l', false)}
            className="w-14 h-14 rounded-full bg-white/15 border border-white/35 text-white text-lg font-bold"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchKey('down', true)}
            onPointerUp={() => onTouchKey('down', false)}
            onPointerCancel={() => onTouchKey('down', false)}
            className="w-12 h-12 rounded-full bg-white/15 border border-white/35 text-white text-sm font-bold"
            aria-label="Abajo / Pogo"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchKey('r', true)}
            onPointerUp={() => onTouchKey('r', false)}
            onPointerCancel={() => onTouchKey('r', false)}
            className="w-14 h-14 rounded-full bg-white/15 border border-white/35 text-white text-lg font-bold"
          >
            ▶
          </button>
          {canInteract && (
            <button
              type="button"
              onClick={() => onTouchAction('interact')}
              className="w-12 h-12 rounded-full bg-[#c2a05a]/45 border border-[#c2a05a] text-white text-xs font-bold"
            >
              Usar
            </button>
          )}
        </div>

        <div className="flex items-end gap-2 pointer-events-auto">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onTouchAction('potion')}
              className="w-11 h-11 rounded-full bg-[#8a1010]/60 border border-white/35 text-white text-xs font-semibold"
            >
              Poc.
            </button>
            <button
              type="button"
              onClick={() => onTouchAction('guard')}
              className="w-11 h-11 rounded-full bg-slate-700/70 border border-white/35 text-white text-xs font-semibold"
            >
              Parry
            </button>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onTouchAction('dash')}
              className="w-12 h-12 rounded-full bg-white/15 border border-white/35 text-white text-xs font-semibold"
            >
              Dash
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchKey('j', true)}
              onPointerUp={() => onTouchKey('j', false)}
              onPointerCancel={() => onTouchKey('j', false)}
              className="w-12 h-12 rounded-full bg-white/15 border border-white/35 text-white text-base font-bold"
            >
              ▲
            </button>
          </div>
          <button
            type="button"
            onClick={() => onTouchAction('attack')}
            className="w-16 h-16 rounded-full bg-[#a31616]/80 border-2 border-[#f2d0d0]/60 text-white text-xl font-bold"
          >
            ⚔
          </button>
        </div>
      </div>
    </>
  );
}
