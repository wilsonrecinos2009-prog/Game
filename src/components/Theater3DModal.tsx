import { Film, Lock, Play, X } from 'lucide-react';
import { CinematicId } from '../game/types';
import { CINEMATICS } from '../game3d/cinematics';

interface Theater3DModalProps {
  unlockedIds: CinematicId[];
  onPlayCinematic: (id: CinematicId) => void;
  onClose: () => void;
}

export function Theater3DModal({
  unlockedIds,
  onPlayCinematic,
  onClose,
}: Theater3DModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080606]/92 p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl border border-[#3d2927] bg-[#141010] p-5 sm:p-7 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#2b201e]">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#c2a05a]">
              Galería Rejugable · {unlockedIds.length}/{CINEMATICS.length} desbloqueadas
            </p>
            <h2 className="font-display text-2xl font-bold text-[#f3e6db] mt-0.5 flex items-center gap-2">
              <Film className="w-5 h-5 text-[#c2a05a]" />
              <span>Teatro de Crónicas 3D</span>
            </h2>
            <p className="text-xs text-[#9e8d82] mt-1">
              Revive las escenas de historia y las entradas de los guardianes del Eclipse en 3D.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-xs font-semibold text-[#e6ddd2] flex items-center gap-1.5 shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Cerrar</span>
          </button>
        </div>

        <div className="overflow-y-auto flex-1 pt-4 pr-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CINEMATICS.map((cin) => {
            const unlocked = unlockedIds.includes(cin.id);
            return (
              <div
                key={cin.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  unlocked
                    ? 'border-[#3d2927] bg-[#0e0b0b]'
                    : 'border-[#241b1a] bg-[#0b0909] opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#9e8d82]">
                    <span>{cin.zoneLabel}</span>
                    <span>{Math.round(cin.durationSec)} s</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#efe7dd] mt-1">
                    {unlocked ? cin.title : 'Cinemática Sellada'}
                  </h3>
                  <p className="text-xs text-[#a99a8e] mt-1 leading-relaxed">
                    {unlocked
                      ? cin.subtitle
                      : 'Alcanza este bioma o enfrenta al guardián correspondiente en campaña para desbloquear esta escena.'}
                  </p>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onPlayCinematic(cin.id)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#c2a05a]/75 bg-[#251b11] hover:bg-[#352616] text-xs font-semibold text-[#f7e5be] flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Reproducir en 3D</span>
                  </button>
                ) : (
                  <div className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#2a201f] bg-[#130e0e] text-xs font-medium text-[#6f6158] flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Bloqueada</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
