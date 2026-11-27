import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Sparkles, X } from 'lucide-react';

interface VoiceOracleModalProps {
  playerName: string;
  zoneName: string;
  stigma: number;
  onClose: () => void;
}

interface TranscriptEntry {
  id: number;
  speaker: 'user' | 'oracle';
  text: string;
}

function float32ToPcmBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function pcm24kBase64ToFloat32(base64: string): Float32Array {
  const bin = atob(base64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(Math.floor(len / 2));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

export function VoiceOracleModal({
  playerName,
  zoneName,
  stigma,
  onClose,
}: VoiceOracleModalProps) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [micMuted, setMicMuted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const micMutedRef = useRef(false);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextIdRef = useRef(1);

  micMutedRef.current = micMuted;

  const stopPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore stopped source
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const disconnect = useCallback(() => {
    stopPlaybackQueue();
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore close
      }
      wsRef.current = null;
    }
    setStatus('idle');
  }, [stopPlaybackQueue]);

  useEffect(() => {
    return () => disconnect();
  }, [disconnect]);

  const appendTranscript = useCallback((speaker: 'user' | 'oracle', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        return [...prev.slice(0, -1), { ...last, text: `${last.text} ${clean}` }];
      }
      return [...prev.slice(-14), { id: nextIdRef.current++, speaker, text: clean }];
    });
  }, []);

  const playAudioChunk = useCallback((base64: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;
    const samples = pcm24kBase64ToFloat32(base64);
    if (samples.length === 0) return;
    const buffer = outCtx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const src = outCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(outCtx.destination);

    const now = outCtx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now + 0.02;
    }
    src.start(nextStartTimeRef.current);
    nextStartTimeRef.current += buffer.duration;
    activeSourcesRef.current.push(src);
    src.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
    };
  }, []);

  const startSession = useCallback(async () => {
    disconnect();
    setErrorMsg(null);
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({
        nom: playerName || 'Errante',
        zone: zoneName || 'Bosque de las Cenizas',
        stigma: String(Math.round(stigma)),
      });
      const ws = new WebSocket(`${proto}//${window.location.host}/live?${qs.toString()}`);
      wsRef.current = ws;

      ws.onopen = () => {
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        source.connect(processor);
        processor.connect(inputCtx.destination);

        processor.onaudioprocess = (event) => {
          if (micMutedRef.current) return;
          if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
          const pcm = float32ToPcmBase64(event.inputBuffer.getChannelData(0));
          wsRef.current.send(JSON.stringify({ audio: pcm }));
        };
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data as string) as {
          ready?: boolean;
          audio?: string;
          inputTranscript?: string;
          outputTranscript?: string;
          interrupted?: boolean;
          error?: string;
          closed?: boolean;
        };
        if (msg.ready) {
          setStatus('live');
        }
        if (msg.error) {
          setErrorMsg(msg.error);
          setStatus('error');
        }
        if (msg.interrupted) {
          stopPlaybackQueue();
        }
        if (msg.audio) {
          playAudioChunk(msg.audio);
        }
        if (msg.inputTranscript) {
          appendTranscript('user', msg.inputTranscript);
        }
        if (msg.outputTranscript) {
          appendTranscript('oracle', msg.outputTranscript);
        }
        if (msg.closed) {
          setStatus('idle');
        }
      };

      ws.onerror = () => {
        setErrorMsg('No se pudo conectar con el servidor de voz en vivo.');
        setStatus('error');
      };

      ws.onclose = () => {
        setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Permiso de micrófono denegado o dispositivo de audio no disponible.'
      );
      setStatus('error');
    }
  }, [appendTranscript, disconnect, playAudioChunk, playerName, stigma, stopPlaybackQueue, zoneName]);

  const sendTextPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: clean }));
    appendTranscript('user', clean);
    setTextInput('');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        disconnect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disconnect, onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080606]/85 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-[#4a3920] bg-[#141010] p-5 sm:p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#2b201e]">
          <div>
            <p className="text-xs font-mono text-[#8fb4d0] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Conversación en Vivo · Bardo del Santuario</span>
            </p>
            <h2 className="font-display text-2xl font-bold text-[#efe7dd] mt-0.5">
              Oráculo de Voz del Eclipse
            </h2>
            <p className="text-xs text-[#9e8d82] mt-0.5">
              {playerName || 'Errante'} · {zoneName} · Estigma {Math.round(stigma)}%
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              disconnect();
              onClose();
            }}
            aria-label="Cerrar Oráculo de Voz"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#3a2a28] bg-[#1a1414] hover:border-[#c2a05a] text-[#d9cfc4]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status & Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3a2a28] bg-[#0e0b0b] p-4">
          <div className="text-xs font-mono">
            <span className="text-[#9e8d82]">Estado: </span>
            <span
              className={
                status === 'live'
                  ? 'text-emerald-400 font-semibold'
                  : status === 'connecting'
                    ? 'text-[#ffd060] font-semibold'
                    : status === 'error'
                      ? 'text-[#ff6b6b] font-semibold'
                      : 'text-[#d9cfc4]'
              }
            >
              {status === 'live'
                ? micMuted
                  ? 'En línea (Micrófono silenciado)'
                  : 'En línea · Escuchando'
                : status === 'connecting'
                  ? 'Abriendo vínculo de voz...'
                  : status === 'error'
                    ? 'Error de conexión'
                    : 'En espera'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {status !== 'live' && status !== 'connecting' ? (
              <button
                type="button"
                onClick={startSession}
                className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#c2a05a] bg-[#2a1f10] hover:bg-[#3a2b16] text-xs font-semibold text-[#ffd890] flex items-center gap-1.5"
              >
                <Mic className="w-4 h-4" />
                <span>Hablar con el Oráculo</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMicMuted((m) => !m)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                    micMuted
                      ? 'border-[#7c2626] bg-[#2a0f0f] text-[#ffb0b0]'
                      : 'border-[#3a2a28] bg-[#1a1414] text-[#d9cfc4]'
                  }`}
                >
                  {micMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{micMuted ? 'Activar mic' : 'Silenciar mic'}</span>
                </button>
                <button
                  type="button"
                  onClick={disconnect}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#7c2626] bg-[#361010] hover:bg-[#4a1414] text-xs font-semibold text-[#ffd0d0] flex items-center gap-1.5"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>Finalizar</span>
                </button>
              </>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-[#6e1a1a] bg-[#240d0d] px-4 py-2.5 text-xs text-[#ff9090]">
            {errorMsg}
          </div>
        )}

        {/* Transcript Log */}
        <div className="mt-4 rounded-xl border border-[#2b201e] bg-[#0b0909] p-4 h-52 overflow-y-auto space-y-2.5">
          {transcript.length === 0 ? (
            <p className="text-xs text-[#7d6e64] text-center mt-16">
              Pulsa «Hablar con el Oráculo» para conversar por voz en tiempo real sobre las melodías del santuario, los altares de pacto o los jefes de esta zona.
            </p>
          ) : (
            transcript.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                  entry.speaker === 'oracle'
                    ? 'bg-[#18130d] border border-[#3d2e18] text-[#efe0c4]'
                    : 'bg-[#141418] border border-[#272a36] text-[#cfd8e6]'
                }`}
              >
                <span className="font-mono font-bold text-[10px] uppercase tracking-wider block mb-0.5 text-[#c2a05a]">
                  {entry.speaker === 'oracle' ? 'Bardo del Santuario' : playerName || 'Tú'}
                </span>
                {entry.text}
              </div>
            ))
          )}
        </div>

        {/* Optional Live Text Input */}
        <form onSubmit={sendTextPrompt} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            disabled={status !== 'live'}
            placeholder={
              status === 'live'
                ? 'También puedes escribirle aquí al Oráculo...'
                : 'Inicia la sesión de voz para enviar mensajes...'
            }
            className="flex-1 min-h-[38px] rounded-lg border border-[#3a2a28] bg-[#0b0909] px-3 text-xs text-[#efe7dd] placeholder:text-[#6e6058] disabled:opacity-45"
          />
          <button
            type="submit"
            disabled={status !== 'live' || !textInput.trim()}
            className="min-h-[38px] px-3.5 rounded-lg border border-[#c2a05a] bg-[#2a1f10] disabled:opacity-40 text-xs font-semibold text-[#ffd890] flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar</span>
          </button>
        </form>
      </div>
    </div>
  );
}
