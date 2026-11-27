import { Film } from 'lucide-react';
import { ControlBindings } from '../game/controls';
import { LORE_STONES, NPCS } from '../game/storyData';
import { HudState, MenuTab, RelicId } from '../game/types';
import { ARMAD, ARMAS, BONFIRES, CLASES, ELITE_BOUNTIES, RELICS, SKILLS, ZONE_NAMES } from '../game/worldData';
import { ControlsEditor } from './ControlsEditor';

interface GameMenuModalProps {
  tab: MenuTab;
  hud: HudState;
  controls: ControlBindings;
  onSelectTab: (tab: MenuTab) => void;
  onClose: () => void;
  onEquip: (idx: number) => void;
  onSell: (idx: number) => void;
  onToggleRelic: (id: RelicId) => void;
  onLearnSkill: (skillId: string) => void;
  onBuy: (kind: 'w' | 'a' | 'p', index: number) => void;
  onFastTravel: (bonfireId: number) => void;
  onUpdateControls: (next: ControlBindings) => void;
  onOpenTheater3D: () => void;
}

const RARITY_TEXT: Record<number, string> = {
  1: 'text-[#d9cfc4]',
  2: 'text-[#8fb4d0]',
  3: 'text-[#c2a05a]',
  4: 'text-[#e04a3a]',
};

export function GameMenuModal({
  tab,
  hud,
  controls,
  onSelectTab,
  onClose,
  onEquip,
  onSell,
  onToggleRelic,
  onLearnSkill,
  onBuy,
  onFastTravel,
  onUpdateControls,
  onOpenTheater3D,
}: GameMenuModalProps) {
  const clsDef = CLASES[hud.cls];
  const priceMult = hud.story.shopPriceMult || 1;
  const potCost = Math.round(25 * priceMult);

  const alignmentLabel =
    hud.story.humanity >= 2
      ? 'Senda del Alba'
      : hud.story.humanity <= -2
        ? 'Senda del Abismo'
        : 'Equilibrio de Ceniza';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/90 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-[#3a2a28] bg-[#141010] p-5 sm:p-7 shadow-2xl max-h-[90vh] flex flex-col">
        {/* Top Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2b201e]">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['inv', 'Mochila'],
                ['sk', `Habilidades${hud.pts > 0 ? ` (${hud.pts})` : ''}`],
                ['codex', `Códice (${hud.story.readLore.length}/8)`],
                ['map', 'Hogueras'],
                ['controls', 'Controles'],
              ] as [MenuTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'border-[#a31616] bg-[#3a0d0d] text-white'
                    : 'border-[#3a2a28] bg-[#1a1414] text-[#c7b9ae] hover:border-[#6e4a44]'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onSelectTab('shop')}
              disabled={!hud.nearBonfire}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                !hud.nearBonfire
                  ? 'border-[#2a201f] bg-[#120e0e] text-[#63564f] cursor-not-allowed'
                  : tab === 'shop'
                    ? 'border-[#a31616] bg-[#3a0d0d] text-white'
                    : 'border-[#3a2a28] bg-[#1a1414] text-[#c7b9ae] hover:border-[#6e4a44]'
              }`}
            >
              Herrero
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-xs sm:text-sm font-semibold text-[#e6ddd2] whitespace-nowrap"
          >
            Volver al juego
          </button>
        </div>

        {/* Character Strip */}
        <div className="py-2.5 text-xs font-mono text-[#a99a8e] flex flex-wrap gap-x-3 gap-y-1 border-b border-[#241b1a]">
          <span className="text-[#e6ddd2] font-semibold">{hud.nom}</span>
          <span>·</span>
          <span>Nv {hud.lv}</span>
          <span>·</span>
          <span>Ataque {hud.atkTotal}</span>
          <span>·</span>
          <span>Defensa {hud.defTotal}</span>
          <span>·</span>
          <span className="text-[#c2a05a]">{hud.oro} Oro</span>
          <span>·</span>
          <span>Pociones {hud.pot}</span>
          <span>·</span>
          <span className="text-[#8fb4d0]">{alignmentLabel}</span>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 pt-4 pr-1 space-y-4">
          {tab === 'inv' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-3.5">
                  <p className="text-xs text-[#8a7a70]">Arma equipada</p>
                  <p className={`text-sm font-semibold mt-0.5 ${RARITY_TEXT[hud.eq.w.r]}`}>
                    {hud.eq.w.n}
                  </p>
                  <p className="font-mono text-xs text-[#9e8d82] mt-0.5">
                    +{hud.eq.w.v} ataque
                  </p>
                </div>

                <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-3.5">
                  <p className="text-xs text-[#8a7a70]">Armadura equipada</p>
                  <p className={`text-sm font-semibold mt-0.5 ${RARITY_TEXT[hud.eq.a.r]}`}>
                    {hud.eq.a.n}
                  </p>
                  <p className="font-mono text-xs text-[#9e8d82] mt-0.5">
                    +{hud.eq.a.v} defensa
                  </p>
                </div>
              </div>

              {/* Reliquias del Eclipse */}
              <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[#c2a05a]">
                    Reliquias del Eclipse
                  </h3>
                  <span className="font-mono tabular-nums text-xs text-[#a99a8e]">
                    {hud.equippedRelics.length}/2 activas · {hud.relics.length}/7 halladas
                  </span>
                </div>

                {hud.relics.length === 0 ? (
                  <p className="text-xs text-[#8a7a70]">
                    Aún no has hallado reliquias. Golpea muros agrietados con destello tenue o derrota campeones para descubrirlas.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {hud.relics.map((rid) => {
                      const rel = RELICS[rid];
                      const active = hud.equippedRelics.includes(rid);
                      return (
                        <div
                          key={rid}
                          className={`rounded-lg border px-3 py-2.5 flex items-center justify-between gap-3 ${
                            active
                              ? 'border-[#c2a05a] bg-[#211a10]'
                              : 'border-[#2b201e] bg-[#141010]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-[#efe7dd] truncate">
                              {rel.name}
                            </p>
                            <p className="text-[11px] text-[#c2a05a]">{rel.subtitle}</p>
                            <p className="text-[11px] text-[#9e8d82] mt-0.5 leading-snug">
                              {rel.desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleRelic(rid)}
                            className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${
                              active
                                ? 'border-[#c2a05a] bg-[#362814] text-[#ffd890]'
                                : 'border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-[#e6ddd2]'
                            }`}
                          >
                            {active ? 'Quitar' : 'Equipar'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {hud.inv.length === 0 ? (
                <p className="text-sm text-[#8a7a70] py-6 text-center">
                  Mochila vacía. Derrota enemigos o abre cofres en las plataformas para obtener botín.
                </p>
              ) : (
                <div className="space-y-2">
                  {hud.inv.map((it, idx) => {
                    const equippedVal = it.k === 'w' ? hud.eq.w.v : hud.eq.a.v;
                    const diff = it.v - equippedVal;
                    const sellGold = Math.max(8, it.v * 3 * it.r);

                    return (
                      <div
                        key={it.id}
                        className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <span className={`text-sm font-semibold ${RARITY_TEXT[it.r]}`}>
                            {it.n}
                          </span>
                          <div className="text-xs font-mono text-[#8a7a70] flex items-center gap-2 mt-0.5">
                            <span>
                              +{it.v} {it.k === 'w' ? 'ataque' : 'defensa'}
                            </span>
                            {diff !== 0 && (
                              <span className={diff > 0 ? 'text-emerald-400' : 'text-red-400'}>
                                ({diff > 0 ? `+${diff}` : diff})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onEquip(idx)}
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-xs font-semibold text-[#e6ddd2] whitespace-nowrap"
                          >
                            Equipar
                          </button>
                          <button
                            type="button"
                            onClick={() => onSell(idx)}
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-[#3a2a28] bg-[#161111] hover:border-[#a31616] text-xs font-medium text-[#b8aca2] whitespace-nowrap"
                          >
                            Vender ({sellGold} Oro)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'sk' && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[#c2a05a]">
                  Árbol de {clsDef.name}
                </h3>
                <span className="font-mono text-sm text-[#e6ddd2]">
                  Puntos disponibles: {hud.pts}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clsDef.branches.map((branch) => (
                  <div key={branch} className="space-y-2.5">
                    <h4 className="font-display text-base font-bold text-[#c82323] border-b border-[#2b201e] pb-1">
                      {branch}
                    </h4>
                    {SKILLS.filter((s) => s.cls === hud.cls && s.branch === branch).map((s) => {
                      const got = Boolean(hud.unlockedSkills[s.id]);
                      const reqMet = !s.req || Boolean(hud.unlockedSkills[s.req]);
                      const canLearn = !got && reqMet && hud.pts >= s.cost;
                      const reqName = s.req
                        ? SKILLS.find((x) => x.id === s.req)?.name
                        : null;

                      return (
                        <div
                          key={s.id}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-3 ${
                            got
                              ? 'border-[#c2a05a] bg-[#241d12]'
                              : reqMet
                                ? 'border-[#3a2a28] bg-[#0e0b0b]'
                                : 'border-[#251c1b] bg-[#0c0909] opacity-55'
                          }`}
                        >
                          <div>
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-semibold text-[#efe7dd]">
                                {s.name}
                              </span>
                              <span className="font-mono text-[11px] text-[#8a7a70]">
                                {s.cost} pt{s.cost > 1 ? 's' : ''}
                                {reqName ? ` · Req: ${reqName}` : ''}
                              </span>
                            </div>
                            <p className="text-xs text-[#9e8d82] mt-1 leading-relaxed">
                              {s.desc}
                            </p>
                          </div>

                          {got ? (
                            <span className="font-mono text-xs font-bold text-[#c2a05a] shrink-0">
                              Aprendida
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onLearnSkill(s.id)}
                              disabled={!canLearn}
                              className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 ${
                                canLearn
                                  ? 'border-[#a31616] bg-[#3a0d0d] hover:bg-[#521212] text-white'
                                  : 'border-[#2c2120] bg-[#161111] text-[#63564f] cursor-not-allowed'
                              }`}
                            >
                              Aprender
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Habilidades de Facción (Altares de Pacto) */}
              <div className="pt-4 border-t border-[#2b201e] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-bold text-[#c2a05a]">
                    Habilidades de Facción (Altares de Pacto)
                  </h4>
                  <span className="font-mono text-xs text-[#9e8d82]">
                    {hud.unlockedFactionSkills.length}/3 desbloqueadas
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {SKILLS.filter((s) => s.cls === 'faction').map((s) => {
                    const got =
                      hud.unlockedFactionSkills.includes(s.id) || Boolean(hud.unlockedSkills[s.id]);
                    return (
                      <div
                        key={s.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                          got
                            ? 'border-[#c2a05a] bg-[#241d12]'
                            : 'border-[#2b201e] bg-[#0e0b0b] opacity-80'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#efe7dd]">{s.name}</span>
                            <span className="font-mono text-[11px] text-[#c2a05a]">
                              {s.branch}
                            </span>
                          </div>
                          <p className="text-xs text-[#9e8d82] mt-1 leading-relaxed">
                            {s.desc}
                          </p>
                        </div>
                        <span
                          className={`font-mono text-[11px] font-semibold ${
                            got ? 'text-[#ffd060]' : 'text-[#8a7a70]'
                          }`}
                        >
                          {got ? 'Activa en combate' : `Sacrifica en Altar de ${s.branch}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'codex' && (
            <div className="space-y-5">
              {/* Decisions Summary */}
              <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#c2a05a]">
                    Registro del Destino
                  </h3>
                  <span className="font-mono text-xs text-[#8fb4d0]">
                    Alineamiento: {alignmentLabel} ({hud.story.humanity >= 0 ? `+${hud.story.humanity}` : hud.story.humanity})
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-3">
                  {NPCS.map((npc) => {
                    const ch = hud.story.npcChoices[npc.id];
                    return (
                      <div
                        key={npc.id}
                        className="rounded-lg border border-[#2b201e] bg-[#141010] p-2.5 text-xs"
                      >
                        <p className="font-semibold text-[#efe7dd]">{npc.name.split(',')[0]}</p>
                        <p className="text-[#9e8d82] mt-0.5">
                          {ch === 'dawn'
                            ? 'Camino del Alba'
                            : ch === 'abyss'
                              ? 'Senda del Abismo'
                              : 'Aún sin encuentro'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Teatro de Crónicas 3D & Cacerías de Élites */}
              <div className="rounded-xl border border-[#4a2b28] bg-[#100b0b] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#f1d9a6] flex items-center gap-2">
                    <Film className="w-4 h-4 text-[#c2a05a]" />
                    <span>Teatro de Crónicas 3D</span>
                  </h3>
                  <p className="text-xs text-[#9e8d82] mt-0.5">
                    {hud.story.unlockedCinematics.length}/6 escenas desbloqueadas para volver a ver en 3D.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenTheater3D}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#c2a05a]/70 bg-[#2a1d12] hover:bg-[#3a2818] text-xs font-semibold text-[#f8e6bd] whitespace-nowrap transition-colors"
                >
                  Abrir Teatro 3D
                </button>
              </div>

              <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#c2a05a]">
                    Cacerías de Élites
                  </h3>
                  <span className="font-mono text-xs text-[#a99a8e]">
                    {hud.story.slainBounties.length}/{ELITE_BOUNTIES.length} abatidos
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {ELITE_BOUNTIES.map((b) => {
                    const slain = hud.story.slainBounties.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className={`rounded-lg border p-2.5 text-xs ${
                          slain
                            ? 'border-[#5a4224] bg-[#1a140c]'
                            : 'border-[#2b201e] bg-[#141010]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#efe7dd] truncate">{b.title}</p>
                          <span
                            className={`font-mono text-[10px] shrink-0 ${
                              slain ? 'text-[#c2a05a]' : 'text-[#d96a74]'
                            }`}
                          >
                            {slain ? 'Abatido' : 'Activa'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8a7a70] mt-0.5">{ZONE_NAMES[b.zone]}</p>
                        <p className="text-[11px] text-[#c2a05a] mt-1 truncate">
                          Botín: {b.rewardItem.n}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Lore Chronicles */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-[#efe7dd]">
                    Crónicas del Eclipse ({hud.story.readLore.length}/8)
                  </h3>
                  <span className="font-mono tabular-nums text-xs text-[#c2a05a]">
                    Muros secretos: {hud.discoveredWalls}/{hud.totalWalls}
                  </span>
                </div>
                {LORE_STONES.map((ls) => {
                  const unlocked = hud.story.readLore.includes(ls.id);
                  return (
                    <div
                      key={ls.id}
                      className={`rounded-xl border p-3.5 ${
                        unlocked
                          ? 'border-[#3a2a28] bg-[#0e0b0b]'
                          : 'border-[#241b1a] bg-[#0b0909] opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold text-[#c2a05a]">
                          {unlocked ? ls.title : 'Estela de Crónica sin descubrir'}
                        </p>
                        <span className="text-[11px] text-[#8a7a70]">
                          {ZONE_NAMES[ls.zone]}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#cfc4b8] leading-relaxed mt-1.5">
                        {unlocked
                          ? ls.text
                          : 'Explora los senderos y plataformas elevadas de esta zona para descifrar este fragmento de la historia.'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'shop' && (
            <div className="space-y-4">
              {priceMult > 1 && (
                <p className="text-xs text-[#e06050]">
                  El fuego blanco se extinguió: los precios del herrero aumentaron un 25%.
                </p>
              )}

              <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#efe7dd]">Poción de sangre</p>
                  <p className="text-xs text-[#9e8d82]">Restaura 55% de vida máxima al instante.</p>
                </div>
                <button
                  type="button"
                  onClick={() => onBuy('p', 0)}
                  disabled={hud.oro < potCost}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#c2a05a] bg-[#241d12] hover:bg-[#342a1a] disabled:opacity-40 text-xs font-mono font-semibold text-[#f1ddb5] whitespace-nowrap"
                >
                  {potCost} Oro
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#c2a05a]">Armas forjadas</h4>
                  {ARMAS.slice(1).map((x, idx) => {
                    const cost = Math.round((x[2] * 60 + x[1] * 8) * priceMult);
                    return (
                      <div
                        key={x[0]}
                        className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className={`text-sm font-semibold ${RARITY_TEXT[x[2]]}`}>
                            {x[0]}
                          </span>
                          <p className="font-mono text-xs text-[#8a7a70]">+{x[1]} ataque</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBuy('w', idx + 1)}
                          disabled={hud.oro < cost}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] disabled:opacity-40 text-xs font-mono text-[#e6ddd2] whitespace-nowrap"
                        >
                          {cost} Oro
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-[#c2a05a]">Armaduras</h4>
                  {ARMAD.slice(1).map((x, idx) => {
                    const cost = Math.round((x[2] * 60 + x[1] * 8) * priceMult);
                    return (
                      <div
                        key={x[0]}
                        className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className={`text-sm font-semibold ${RARITY_TEXT[x[2]]}`}>
                            {x[0]}
                          </span>
                          <p className="font-mono text-xs text-[#8a7a70]">+{x[1]} defensa</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBuy('a', idx + 1)}
                          disabled={hud.oro < cost}
                          className="min-h-[34px] px-3 py-1 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] disabled:opacity-40 text-xs font-mono text-[#e6ddd2] whitespace-nowrap"
                        >
                          {cost} Oro
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#9e8d82]">
                Viaja rápidamente entre las hogueras descubiertas para descansar o explorar.
              </p>
              {BONFIRES.map((b) => {
                const discovered = hud.discoveredBonfires.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
                      discovered
                        ? 'border-[#3a2a28] bg-[#0e0b0b]'
                        : 'border-[#241b1a] bg-[#0b0909] opacity-55'
                    }`}
                  >
                    <div>
                      <p className="font-display text-sm font-bold text-[#efe7dd]">
                        {discovered ? b.name : 'Hoguera sin descubrir'}
                      </p>
                      <p className="text-xs text-[#8a7a70] mt-0.5">{ZONE_NAMES[b.zone]}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!discovered}
                      onClick={() => {
                        onFastTravel(b.id);
                        onClose();
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] disabled:opacity-40 text-xs font-semibold text-[#e6ddd2] whitespace-nowrap"
                    >
                      {discovered ? 'Viajar aquí' : 'Bloqueada'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'controls' && (
            <ControlsEditor controls={controls} onUpdateControls={onUpdateControls} />
          )}
        </div>
      </div>
    </div>
  );
}
