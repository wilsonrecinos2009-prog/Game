import { PROLOGUE_BY_CLASS } from '../game/storyData';
import { ClassId } from '../game/types';

interface IntroModalProps {
  playerName: string;
  cls: ClassId;
  onBeginJourney: () => void;
}

export function IntroModal({ playerName, cls, onBeginJourney }: IntroModalProps) {
  const story = PROLOGUE_BY_CLASS[cls];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606] p-4 sm:p-8 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-[#3a2a28] bg-[#141010] p-6 sm:p-10 shadow-2xl">
        <p className="text-xs font-semibold text-[#c2a05a]">
          Prólogo · {playerName || 'Sin Nombre'}
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#c82323] mt-1">
          {story.headline}
        </h2>

        <div className="mt-6 space-y-4 text-sm sm:text-base text-[#d9cfc4] leading-relaxed">
          {story.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        <div className="mt-8 pt-5 border-t border-[#2b201e] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-[#8a7a70]">
            Consejo: S + Atacar en el aire realiza un Golpe Descendente. Pulsa F o clic derecho para Parry.
          </p>
          <button
            type="button"
            onClick={onBeginJourney}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm whitespace-nowrap transition-colors shrink-0"
          >
            Despertar entre las cenizas
          </button>
        </div>
      </div>
    </div>
  );
}
