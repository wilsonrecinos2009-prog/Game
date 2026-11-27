import { ENDINGS } from '../game/storyData';
import { EndingId, StoryFlags } from '../game/types';

interface VictoryModalProps {
  mode: 'FINAL_CHOICE' | 'VICTORY';
  playerName: string;
  story: StoryFlags;
  chosenEnding: EndingId;
  onSelectEnding: (ending: EndingId) => void;
  onContinueExploring: () => void;
  onNewGame: () => void;
}

export function VictoryModal({
  mode,
  playerName,
  story,
  chosenEnding,
  onSelectEnding,
  onContinueExploring,
  onNewGame,
}: VictoryModalProps) {
  const canUnlockSecretDawn =
    story.npcChoices.vael === 'dawn' &&
    story.npcChoices.seraphina === 'dawn' &&
    story.readLore.length >= 3;

  if (mode === 'FINAL_CHOICE') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/92 backdrop-blur-sm p-4 overflow-y-auto">
        <div className="w-full max-w-2xl rounded-2xl border border-[#c2a05a]/70 bg-[#141010] p-6 sm:p-8 shadow-2xl">
          <p className="text-xs font-semibold text-[#c2a05a]">
            El Trono del Sol Negro · Decisión Final
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#c82323] mt-1">
            Malakor cae de rodillas
          </h2>

          <p className="text-sm text-[#d9cfc4] leading-relaxed mt-4">
            La armadura del Señor del Eclipse se agrieta frente a {playerName}. En su pecho late
            el péndulo detenido del tiempo. Con su último aliento, el Rey te mira:
            «Fui la cerradura para que la nada no los devorara... Ahora el reloj es tuyo,
            Desenterrador.»
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => onSelectEnding('break')}
              className="w-full text-left rounded-xl border border-[#3a2a28] bg-[#0e0b0b] hover:border-[#c2a05a] p-4 transition-colors"
            >
              <p className="font-display text-base font-bold text-[#efe7dd]">
                Romper el Reloj de Hierro
              </p>
              <p className="text-xs text-[#9e8d82] mt-1">
                Destruye el Eclipse para siempre. El tiempo vuelve a correr, cruel y mortal, pero libre.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onSelectEnding('usurp')}
              className="w-full text-left rounded-xl border border-[#3a2a28] bg-[#130b0b] hover:border-[#a31616] p-4 transition-colors"
            >
              <p className="font-display text-base font-bold text-[#e5a3a3]">
                Usurpar la Corona Carmesí
              </p>
              <p className="text-xs text-[#9e8d82] mt-1">
                Absorbe el núcleo del Eclipse y ocupa el trono eterno para someter al abismo bajo tu voluntad.
              </p>
            </button>

            <button
              type="button"
              disabled={!canUnlockSecretDawn}
              onClick={() => onSelectEnding('dawn')}
              className={`w-full text-left rounded-xl border p-4 transition-colors ${
                canUnlockSecretDawn
                  ? 'border-[#c2a05a] bg-[#241d12] hover:bg-[#312718]'
                  : 'border-[#251c1b] bg-[#0b0909] opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-base font-bold text-[#f8e6bd]">
                  El Alba Sin Sombras (Final Secreto)
                </p>
                {!canUnlockSecretDawn && (
                  <span className="font-mono text-[11px] text-[#8a7a70]">Bloqueado</span>
                )}
              </div>
              <p className="text-xs text-[#b8aca2] mt-1">
                {canUnlockSecretDawn
                  ? 'Funde tu Fragmento de Alba con el Eclipse para liberar al mundo sin desatar la oscuridad.'
                  : 'Requiere haber ayudado a Vael y a Seraphina y haber leído al menos 3 Crónicas del Eclipse.'}
              </p>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const ending = ENDINGS[chosenEnding];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/92 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-2xl border border-[#c2a05a]/70 bg-[#141010] p-6 sm:p-8 shadow-2xl">
        <p className="text-xs font-semibold text-[#c2a05a]">{ending.subtitle}</p>
        <h2 className="font-display text-3xl font-extrabold text-[#c82323] mt-1">
          {ending.title}
        </h2>

        <div className="mt-4 space-y-3 text-sm text-[#d9cfc4] leading-relaxed">
          {ending.paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          <p className="italic text-[#c2a05a] pt-1">{ending.epilogue}</p>
        </div>

        <div className="mt-5 pt-4 border-t border-[#2b201e] text-xs font-mono text-[#9e8d82] flex flex-wrap gap-x-4 gap-y-1">
          <span>Crónicas leídas: {story.readLore.length}/8</span>
          <span>·</span>
          <span>Humanidad: {story.humanity >= 0 ? `+${story.humanity}` : story.humanity}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <button
            type="button"
            onClick={onContinueExploring}
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm whitespace-nowrap transition-colors"
          >
            Seguir explorando
          </button>
          <button
            type="button"
            onClick={onNewGame}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#3a2a28] bg-[#1d1514] hover:border-[#c2a05a] text-[#e6ddd2] font-semibold text-sm whitespace-nowrap transition-colors"
          >
            Nueva partida
          </button>
        </div>
      </div>
    </div>
  );
}
