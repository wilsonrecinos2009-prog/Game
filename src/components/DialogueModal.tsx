import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Swords } from 'lucide-react';
import { getNpcStigmaTier } from '../game/storyData';
import { drawNpcSprite } from '../game/sprites';
import { BossDialogueProfile, NpcDef, StoryFlags } from '../game/types';

interface DialogueTurn {
  role: 'user' | 'model';
  text: string;
}

interface DialogueModalProps {
  npc?: NpcDef | null;
  boss?: BossDialogueProfile | null;
  story: StoryFlags;
  stigma: number;
  playerName: string;
  playerClass: string;
  zoneName: string;
  covenantName: string | null;
  bloodEclipseActive: boolean;
  onChooseNpc?: (npcId: string, choiceId: string) => string;
  onSootheStigma?: (npcId: string) => boolean;
  onChooseBossParley?: (bossId: BossDialogueProfile['id'], choiceId: string) => string;
  onClose: () => void;
}

function drawBossEmblemPortrait(
  ctx: CanvasRenderingContext2D,
  boss: BossDialogueProfile,
  tick: number,
  stigma: number,
  bloodEclipseActive: boolean
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Ruined backdrop
  ctx.fillStyle = bloodEclipseActive ? '#17080a' : '#0e0b0b';
  ctx.fillRect(0, 0, w, h);

  // Eclipse ring behind boss silhouette
  const pulse = Math.sin(tick * 0.06) * 2;
  ctx.strokeStyle = stigma >= 55 || bloodEclipseActive ? '#c92232' : boss.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(w / 2, 40, 22 + pulse * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#070506';
  ctx.beginPath();
  ctx.arc(w / 2, 40, 17, 0, Math.PI * 2);
  ctx.fill();

  // Floor rubble
  ctx.fillStyle = '#241c1a';
  ctx.fillRect(0, 82, w, 18);

  // Floating ash / embers
  for (let i = 0; i < 6; i++) {
    const ex = ((i * 19 + tick * 0.6) % (w - 8)) + 4;
    const ey = 78 - ((tick * 0.7 + i * 17) % 68);
    ctx.fillStyle = i % 2 === 0 ? boss.accent : '#9e8d82';
    ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
  }

  // Stylized pixel silhouette & weapon motif per boss
  ctx.fillStyle = boss.color;
  ctx.fillRect(36, 46, 28, 36);
  ctx.fillRect(42, 30, 16, 16);

  if (boss.id === 'Kael el Renegado') {
    // Greatsword silhouette & golden visor slit
    ctx.fillStyle = '#c8d2dc';
    ctx.fillRect(66, 16, 4, 58);
    ctx.fillStyle = '#c2a05a';
    ctx.fillRect(61, 62, 14, 3);
    ctx.fillRect(45, 36, 10, 2);
  } else if (boss.id === 'Vespera, Dama del Relicario') {
    // Tall veil & chalice/lance crest
    ctx.fillStyle = '#42294d';
    ctx.fillRect(34, 34, 32, 48);
    ctx.fillStyle = boss.accent;
    ctx.fillRect(48, 18, 4, 14);
    ctx.fillRect(44, 22, 12, 3);
    ctx.fillRect(45, 38, 10, 2);
  } else if (boss.id === 'Verdugo Silencioso') {
    // Iron cage helm & guillotine blade
    ctx.fillStyle = '#5a5350';
    ctx.fillRect(40, 28, 20, 18);
    ctx.fillStyle = '#181414';
    ctx.fillRect(44, 34, 12, 3);
    ctx.fillStyle = '#b4bcc4';
    ctx.fillRect(24, 18, 7, 56);
    ctx.fillStyle = boss.accent;
    ctx.fillRect(24, 62, 7, 12);
  } else {
    // Malakor: horned crown & crimson core
    ctx.fillStyle = '#7c1822';
    ctx.fillRect(38, 20, 4, 14);
    ctx.fillRect(58, 20, 4, 14);
    ctx.fillStyle = '#ff4455';
    ctx.fillRect(46, 52, 8, 8);
    ctx.fillStyle = '#ffd060';
    ctx.fillRect(45, 36, 3, 2);
    ctx.fillRect(52, 36, 3, 2);
  }
}

export function DialogueModal({
  npc,
  boss,
  story,
  stigma,
  playerName,
  playerClass,
  zoneName,
  covenantName,
  bloodEclipseActive,
  onChooseNpc,
  onSootheStigma,
  onChooseBossParley,
  onClose,
}: DialogueModalProps) {
  const portraitRef = useRef<HTMLCanvasElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const isBoss = Boolean(boss);
  const existingNpcChoice = npc ? story.npcChoices[npc.id] : undefined;

  const [replyText, setReplyText] = useState<string | null>(null);
  const [currentStigma, setCurrentStigma] = useState(stigma);
  const [soothed, setSoothed] = useState(false);
  const [parleyResolved, setParleyResolved] = useState(false);

  const [chatHistory, setChatHistory] = useState<DialogueTurn[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    setReplyText(null);
    setCurrentStigma(stigma);
    setSoothed(false);
    setParleyResolved(false);
    setChatHistory([]);
    setChatInput('');
    setChatError(null);
  }, [npc?.id, boss?.id, stigma]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, chatLoading]);

  const tier = getNpcStigmaTier(currentStigma);
  const npcReaction = npc && tier !== 'serene' ? npc.stigmaReactions[tier] : null;

  useEffect(() => {
    const canvas = portraitRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let raf = 0;
    let tick = 0;
    const draw = () => {
      tick++;
      if (npc) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#0e0b0b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#241c1a';
        ctx.fillRect(0, 82, canvas.width, 18);
        drawNpcSprite(ctx, npc, 48, 82, tick, existingNpcChoice, 3, currentStigma, true);
      } else if (boss) {
        drawBossEmblemPortrait(ctx, boss, tick, currentStigma, bloodEclipseActive);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [npc, boss, existingNpcChoice, currentStigma, bloodEclipseActive]);

  if (!npc && !boss) return null;

  const speakerName = npc ? npc.name : boss!.name;
  const speakerRole = npc ? npc.role : boss!.role;
  const speakerBio = npc
    ? `${npc.role}. Su actitud actual depende del Estigma (${currentStigma}%) y de la senda tomada en las ruinas.`
    : boss!.ruinBio;

  const bodyText = replyText
    ? replyText
    : npc
      ? soothed
        ? '«Respira hondo... El fuego del Alba ha disipado el peso del Estigma en tu sangre. No permitas que la oscuridad nuble tu acero.»'
        : npcReaction
          ? existingNpcChoice === 'dawn'
            ? npcReaction.afterDawnOverride
            : existingNpcChoice === 'abyss'
              ? npcReaction.afterAbyssOverride
              : npcReaction.greetingOverride
          : existingNpcChoice === 'dawn'
            ? npc.afterDawn
            : existingNpcChoice === 'abyss'
              ? npc.afterAbyss
              : npc.greeting
      : currentStigma >= 50
        ? boss!.stigmaGreeting
        : story.humanity >= 2
          ? boss!.dawnGreeting
          : boss!.greeting;

  const attitudeLabel = isBoss
    ? currentStigma >= 50
      ? 'Receloso del Estigma'
      : story.humanity >= 2
        ? 'Respetuoso'
        : 'Hostil'
    : soothed
      ? 'Aliviado'
      : existingNpcChoice === 'abyss' && npcReaction
        ? 'Hostil'
        : npcReaction
          ? npcReaction.attitudeLabel
          : existingNpcChoice === 'dawn'
            ? 'Aliado'
            : existingNpcChoice === 'abyss'
              ? 'Rencoroso'
              : 'Sereno';

  const attitudeTextColor =
    isBoss || tier === 'consumed' || existingNpcChoice === 'abyss'
      ? 'text-[#ff7676]'
      : tier === 'fearful'
        ? 'text-[#f08b4a]'
        : tier === 'uneasy'
          ? 'text-[#e0b868]'
          : 'text-[#9ec2dc]';

  const canSoothe = Boolean(
    npc && existingNpcChoice === 'dawn' && currentStigma >= 35 && !soothed && !replyText
  );

  const quickTopics = isBoss
    ? [
        '¿Por qué sigues protegiendo estas ruinas?',
        '¿Qué ocurrió realmente el día del Eclipse?',
        '¿Crees que este mundo merece otro amanecer?',
      ]
    : [
        '¿Qué recuerdas de estas ruinas y del Reloj?',
        '¿Qué peligro me aguarda más adelante?',
        '¿Qué ves en mi Estigma y en mi pacto?',
      ];

  const sendRuinMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || chatLoading) return;
    setChatError(null);
    setChatInput('');

    const nextHistory: DialogueTurn[] = [...chatHistory, { role: 'user', text: trimmed }];
    setChatHistory(nextHistory);
    setChatLoading(true);

    try {
      const res = await fetch('/api/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          speakerType: isBoss ? 'boss' : 'npc',
          speakerName,
          speakerRole,
          speakerBio,
          message: trimmed,
          history: chatHistory.slice(-6),
          context: {
            playerName,
            playerClass,
            zoneName: boss ? boss.zoneName : zoneName,
            stigma: currentStigma,
            humanity: story.humanity,
            covenant: covenantName,
            npcChoice: npc ? existingNpcChoice || null : null,
            defeatedMiniBosses: story.defeatedMiniBosses,
            readLoreCount: story.readLore.length,
            bloodEclipseActive,
          },
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setChatError(data.error || 'No se pudo obtener respuesta en las ruinas.');
        return;
      }
      setChatHistory((prev) => [...prev, { role: 'model', text: data.reply! }]);
    } catch {
      setChatError('Error de conexión al intentar conversar en las ruinas.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendRuinMessage(chatInput);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080606]/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-[#3a2a28] bg-[#141010] p-6 sm:p-7 shadow-2xl my-auto">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <canvas
            ref={portraitRef}
            width={100}
            height={100}
            className="w-[100px] h-[100px] rounded-xl border border-[#3a2a28] pixelated shrink-0"
          />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums text-[#9e8d82]">
              <span className="text-[#c2a05a] font-semibold">{speakerRole}</span>
              <span aria-hidden="true">·</span>
              <span className={attitudeTextColor}>{attitudeLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Estigma {currentStigma}%</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#efe7dd] mt-1">
              {speakerName}
            </h2>
            <p className="text-sm sm:text-base text-[#d9cfc4] leading-relaxed mt-3">
              {bodyText}
            </p>
          </div>
        </div>

        {/* Interactive Ruin Conversation Section */}
        <div className="mt-5 pt-4 border-t border-[#2b201e]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold text-[#c2a05a] flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Conversar en las ruinas</span>
            </span>
            <span className="text-[11px] font-mono text-[#8b7a70]">
              {isBoss ? 'Parlamento previo al duelo' : 'Pregunta libre sobre el mundo'}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {quickTopics.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={chatLoading}
                onClick={() => void sendRuinMessage(topic)}
                className="px-3 py-1.5 rounded-lg border border-[#322422] bg-[#0e0b0b] hover:border-[#c2a05a] disabled:opacity-50 text-xs text-[#d9cfc4] transition-colors text-left"
              >
                {topic}
              </button>
            ))}
          </div>

          {(chatHistory.length > 0 || chatLoading || chatError) && (
            <div className="mb-2.5 max-h-40 overflow-y-auto rounded-xl border border-[#2b201e] bg-[#0d0a0a] p-3 space-y-2.5">
              {chatHistory.map((turn, idx) => (
                <div key={idx} className="text-xs sm:text-sm leading-relaxed">
                  <span
                    className={`font-semibold mr-1.5 ${
                      turn.role === 'user' ? 'text-[#8fb4d0]' : 'text-[#c2a05a]'
                    }`}
                  >
                    {turn.role === 'user' ? `${playerName}:` : `${speakerName.split(',')[0]}:`}
                  </span>
                  <span className="text-[#e2d8ce]">{turn.text}</span>
                </div>
              ))}
              {chatLoading && (
                <p className="text-xs italic text-[#9e8d82]">
                  {speakerName.split(',')[0]} escucha el viento entre las ruinas...
                </p>
              )}
              {chatError && (
                <p className="text-xs text-[#ff8484]">{chatError}</p>
              )}
              <div ref={transcriptEndRef} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={chatLoading}
              maxLength={240}
              placeholder={`Habla con ${speakerName.split(',')[0]} sobre estas ruinas...`}
              className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-[#3a2a28] bg-[#0e0b0b] px-3.5 text-sm text-[#efe7dd] placeholder:text-[#7c6d64] focus:outline-none focus:border-[#c2a05a]"
            />
            <button
              type="submit"
              disabled={chatLoading || !chatInput.trim()}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[#5a4224] bg-[#1d150c] hover:border-[#c2a05a] disabled:opacity-45 text-xs font-semibold text-[#ebd197] flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Hablar</span>
            </button>
          </form>
        </div>

        {/* Tactical / Moral Choices or Continue */}
        <div className="mt-5 pt-4 border-t border-[#2b201e] space-y-2.5">
          {npc && !existingNpcChoice && !replyText && onChooseNpc ? (
            npc.choices.map((ch) => {
              const extraStigmaHint =
                currentStigma >= 40 && ch.alignment === 'dawn'
                  ? ' · Calma -30% de Estigma'
                  : currentStigma >= 55 && ch.alignment === 'abyss'
                    ? ' · Resonancia de Estigma (+25 Furia, +20 Oro)'
                    : '';
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    const reply = onChooseNpc(npc.id, ch.id);
                    if (ch.alignment === 'dawn' && currentStigma >= 40) {
                      setCurrentStigma((prev) => Math.max(0, prev - 30));
                    }
                    setReplyText(reply);
                  }}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                    ch.alignment === 'dawn'
                      ? 'border-[#3a2a28] bg-[#0e0b0b] hover:border-[#c2a05a]'
                      : 'border-[#3a2a28] bg-[#130b0b] hover:border-[#a31616]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#efe7dd]">{ch.label}</p>
                  <p
                    className={`font-mono text-xs mt-1 ${
                      ch.alignment === 'dawn' ? 'text-[#c2a05a]' : 'text-[#e06050]'
                    }`}
                  >
                    {ch.hint}
                    {extraStigmaHint}
                  </p>
                </button>
              );
            })
          ) : isBoss && !parleyResolved && !replyText && onChooseBossParley ? (
            <>
              <p className="text-xs font-semibold text-[#b8a79b]">
                Elige tu postura antes de cruzar espadas:
              </p>
              {boss!.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    const reply = onChooseBossParley(boss!.id, ch.id);
                    if (ch.stance === 'dawn') {
                      setCurrentStigma((prev) => Math.max(0, prev - 20));
                    } else if (ch.stance === 'stigma') {
                      setCurrentStigma((prev) => Math.min(100, prev + 18));
                    }
                    setParleyResolved(true);
                    setReplyText(reply);
                  }}
                  className={`w-full text-left rounded-xl border p-3 transition-colors ${
                    ch.stance === 'stigma'
                      ? 'border-[#4a1c1c] bg-[#150b0b] hover:border-[#c92232]'
                      : ch.stance === 'dawn'
                        ? 'border-[#2f3b46] bg-[#0e1318] hover:border-[#8fb4d0]'
                        : 'border-[#4a3a24] bg-[#14100b] hover:border-[#c2a05a]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#efe7dd]">{ch.label}</p>
                  <p
                    className={`font-mono text-xs mt-1 ${
                      ch.stance === 'stigma'
                        ? 'text-[#e06050]'
                        : ch.stance === 'dawn'
                          ? 'text-[#8fb4d0]'
                          : 'text-[#c2a05a]'
                    }`}
                  >
                    {ch.hint}
                  </p>
                </button>
              ))}
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {canSoothe && npc && onSootheStigma && (
                <button
                  type="button"
                  onClick={() => {
                    if (onSootheStigma(npc.id)) {
                      setCurrentStigma(0);
                      setSoothed(true);
                    }
                  }}
                  className="min-h-[42px] px-5 py-2 rounded-xl border border-[#8fb4d0]/70 bg-[#14202b] hover:bg-[#1b2c3b] text-[#d9ecfb] font-semibold text-sm whitespace-nowrap transition-colors"
                >
                  Aplacar Estigma (-{currentStigma}% y +15 Vida)
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-6 py-2 rounded-xl bg-[#a31616] hover:bg-[#be1e1e] text-white font-display font-bold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                {isBoss ? <Swords className="w-4 h-4" /> : null}
                <span>{isBoss ? 'Desenvainar y combatir' : 'Continuar camino'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
