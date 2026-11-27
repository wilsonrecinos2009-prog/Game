import { useState } from 'react';
import { ActiveCovenant, CovenantAltar, FactionBlessing, HudState } from '../game/types';
import { FACTION_BLESSINGS, FACTION_SKILL_BY_KIND, SKILLS, ZONE_NAMES } from '../game/worldData';

interface AltarModalProps {
  altar: CovenantAltar;
  info: {
    mhp: number;
    hp: number;
    stigma: number;
    activeCovenant: ActiveCovenant | null;
    activeBlessing: FactionBlessing | null;
    factionSkills: string[];
  };
  hud: HudState;
  onOffer: (
    altarId: string,
    rewardKind: 'blessing' | 'skill',
    sacrificeType: 'hp' | 'stigma'
  ) => { ok: boolean; message: string };
  onClose: () => void;
}

const FACTION_ACCENTS: Record<
  CovenantAltar['kind'],
  { border: string; title: string; badge: string }
> = {
  ash: {
    border: 'border-[#7c4a26]',
    title: 'text-[#f0a462]',
    badge: 'bg-[#2a190c] border-[#7c4a26] text-[#f0a462]',
  },
  dawn: {
    border: 'border-[#8a7030]',
    title: 'text-[#ffd878]',
    badge: 'bg-[#261f0d] border-[#8a7030] text-[#ffd878]',
  },
  blood: {
    border: 'border-[#7e1a26]',
    title: 'text-[#ff7888]',
    badge: 'bg-[#280b10] border-[#7e1a26] text-[#ff7888]',
  },
};

export function AltarModal({ altar, info, hud, onOffer, onClose }: AltarModalProps) {
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const mhp = hud.mhp || info.mhp;
  const hp = hud.hp ?? info.hp;
  const stigma = hud.stigma ?? info.stigma;
  const factionSkills =
    hud.unlockedFactionSkills.length > 0 ? hud.unlockedFactionSkills : info.factionSkills;

  const blessingDef = FACTION_BLESSINGS[altar.kind];
  const skillId = FACTION_SKILL_BY_KIND[altar.kind];
  const skillDef = SKILLS.find((s) => s.id === skillId);
  const skillLearned = factionSkills.includes(skillId);

  const hpCostBlessing = Math.max(12, Math.round(mhp * 0.15));
  const hpCostSkill = Math.max(16, Math.round(mhp * 0.22));

  const canPayHpBlessing = mhp - hpCostBlessing >= 45;
  const canPayStigmaBlessing = stigma >= 20;

  const canPayHpSkill = !skillLearned && mhp - hpCostSkill >= 45;
  const canPayStigmaSkill = !skillLearned && stigma >= 25;

  const accent = FACTION_ACCENTS[altar.kind];
  const sameBlessingActive = hud.activeBlessing?.kind === altar.kind;

  const handleRitual = (rewardKind: 'blessing' | 'skill', sacrificeType: 'hp' | 'stigma') => {
    const res = onOffer(altar.id, rewardKind, sacrificeType);
    setFeedback(res);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className={`w-full max-w-3xl rounded-2xl border ${accent.border} bg-[#141010] p-5 sm:p-7 shadow-2xl`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#2b201e]">
          <div>
            <p className="text-xs font-mono text-[#9e8d82]">
              Altar de Pacto · {ZONE_NAMES[altar.zone]}
            </p>
            <h2 className={`font-display text-2xl font-bold mt-0.5 ${accent.title}`}>
              {altar.name}
            </h2>
            <p className="text-xs text-[#cbb8ac] mt-1">
              Pacto: <span className="text-[#efe7dd] font-semibold">{altar.boon}</span>
              {' · '}
              <span className="text-[#e06a6a]">{altar.curse}</span>
            </p>
          </div>

          <div className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums ${accent.badge}`}>
            Salud Máx.: {mhp} ({hp}/{mhp}) · Estigma: {stigma}%
          </div>
        </div>

        {/* Active Blessing Banner */}
        {hud.activeBlessing && (
          <div className="mt-4 rounded-xl border border-[#4a391c] bg-[#1b150c] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-semibold text-[#ffd060]">
                Bendición activa: {hud.activeBlessing.name}
              </span>
              <span className="text-[#b8a99a]"> · {hud.activeBlessing.desc}</span>
            </div>
            <span className="font-mono tabular-nums text-[#ffd060] shrink-0">
              {hud.activeBlessing.remainingSec}s
            </span>
          </div>
        )}

        {/* Ritual Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {/* Card 1: Temporary Blessing */}
          <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#c2a05a]">
                  Bendición Temporal · {blessingDef.durationSec}s
                </span>
                {sameBlessingActive && (
                  <span className="text-[11px] font-mono text-[#ffd060]">Activa</span>
                )}
              </div>
              <h3 className="font-display text-lg font-bold text-[#efe7dd] mt-1">
                {blessingDef.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#bfb2a6] leading-relaxed mt-1.5">
                {blessingDef.desc}
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#261c1a]">
              <button
                type="button"
                disabled={!canPayHpBlessing}
                onClick={() => handleRitual('blessing', 'hp')}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#5a2222] bg-[#210d0d] hover:border-[#d93636] disabled:opacity-40 disabled:cursor-not-allowed text-left flex items-center justify-between gap-2 transition-colors"
              >
                <span className="text-xs font-semibold text-[#f2dada]">
                  Sacrificar Salud Máxima
                </span>
                <span className="font-mono tabular-nums text-xs text-[#ff8484]">
                  -{hpCostBlessing} Salud Máx.
                </span>
              </button>

              <button
                type="button"
                disabled={!canPayStigmaBlessing}
                onClick={() => handleRitual('blessing', 'stigma')}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#4a3520] bg-[#1a130b] hover:border-[#c2a05a] disabled:opacity-40 disabled:cursor-not-allowed text-left flex items-center justify-between gap-2 transition-colors"
              >
                <span className="text-xs font-semibold text-[#efe7dd]">
                  Ofrecer Estigma acumulado
                </span>
                <span className="font-mono tabular-nums text-xs text-[#ffd060]">
                  -25% Estigma (mín. 20%)
                </span>
              </button>
            </div>
          </div>

          {/* Card 2: Exclusive Faction Skill */}
          <div className="rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#d97a82]">
                  Habilidad Exclusiva de Facción
                </span>
                {skillDef?.fury ? (
                  <span className="text-[11px] font-mono tabular-nums text-[#d8a74a]">
                    {skillDef.fury} Furia
                  </span>
                ) : null}
              </div>
              <h3 className="font-display text-lg font-bold text-[#efe7dd] mt-1">
                {skillDef?.name || 'Arte de Facción'}
              </h3>
              <p className="text-xs sm:text-sm text-[#bfb2a6] leading-relaxed mt-1.5">
                {skillDef?.desc}
              </p>
            </div>

            {skillLearned ? (
              <div className="pt-3 border-t border-[#261c1a]">
                <div className="rounded-lg border border-[#5a4224] bg-[#1d160c] px-3 py-2.5 text-xs font-semibold text-[#ffd060] text-center">
                  Ya dominas esta habilidad de facción
                </div>
              </div>
            ) : (
              <div className="space-y-2 pt-3 border-t border-[#261c1a]">
                <button
                  type="button"
                  disabled={!canPayHpSkill}
                  onClick={() => handleRitual('skill', 'hp')}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#5a2222] bg-[#210d0d] hover:border-[#d93636] disabled:opacity-40 disabled:cursor-not-allowed text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="text-xs font-semibold text-[#f2dada]">
                    Sacrificar Salud Máxima
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#ff8484]">
                    -{hpCostSkill} Salud Máx.
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canPayStigmaSkill}
                  onClick={() => handleRitual('skill', 'stigma')}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#4a3520] bg-[#1a130b] hover:border-[#c2a05a] disabled:opacity-40 disabled:cursor-not-allowed text-left flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="text-xs font-semibold text-[#efe7dd]">
                    Ofrecer Estigma acumulado
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#ffd060]">
                    -35% Estigma (mín. 25%)
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              feedback.ok
                ? 'border-[#5a4224] bg-[#1c150b] text-[#f5dfb0]'
                : 'border-[#6e1a1a] bg-[#240d0d] text-[#ff9090]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-[#2b201e] flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#8a7a70]">
            Al sellar el pacto quedarás ligado a esta facción y su habilidad se añadirá a tus accesos rápidos.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm whitespace-nowrap transition-colors shrink-0"
          >
            Volver al camino
          </button>
        </div>
      </div>
    </div>
  );
}
