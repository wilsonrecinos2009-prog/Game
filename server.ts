import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, Modality, ThinkingLevel, type LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createTextAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface DialogueTurn {
  role: 'user' | 'model';
  text: string;
}

interface DialogueRequestBody {
  speakerType?: 'npc' | 'boss';
  speakerName?: string;
  speakerRole?: string;
  speakerBio?: string;
  message?: string;
  history?: DialogueTurn[];
  context?: {
    playerName?: string;
    playerClass?: string;
    zoneName?: string;
    stigma?: number;
    humanity?: number;
    covenant?: string | null;
    npcChoice?: string | null;
    defeatedMiniBosses?: string[];
    readLoreCount?: number;
    bloodEclipseActive?: boolean;
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/dialogue', async (req, res) => {
    const ai = createTextAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Falta configurar GEMINI_API_KEY en Configuración > Secretos para entablar conversaciones libres en las ruinas.',
      });
      return;
    }

    const body = (req.body || {}) as DialogueRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const speakerName = typeof body.speakerName === 'string' ? body.speakerName.trim() : '';

    if (!message || !speakerName) {
      res.status(400).json({ error: 'Solicitud incompleta: falta el interlocutor o el mensaje.' });
      return;
    }

    const speakerType = body.speakerType === 'boss' ? 'boss' : 'npc';
    const speakerRole = body.speakerRole || 'Eco de las Ruinas';
    const speakerBio = body.speakerBio || '';
    const ctx = body.context || {};
    const stigma = typeof ctx.stigma === 'number' ? Math.round(ctx.stigma) : 0;
    const humanity = typeof ctx.humanity === 'number' ? ctx.humanity : 0;
    const defeated = Array.isArray(ctx.defeatedMiniBosses) && ctx.defeatedMiniBosses.length > 0
      ? ctx.defeatedMiniBosses.join(', ')
      : 'ninguno todavía';
    const readLoreCount = typeof ctx.readLoreCount === 'number' ? ctx.readLoreCount : 0;

    const systemInstruction = [
      `Eres "${speakerName}" (${speakerRole}) dentro del RPG de fantasía oscura y ruinas "Eclipse de Hierro".`,
      speakerBio ? `Identidad y trasfondo: ${speakerBio}` : '',
      `Responde SIEMPRE en español con voz literaria, ruinosa, melancólica y tensa (cenizas, hierro oxidado, relojes detenidos, ecos del Eclipse).`,
      `Mantente estrictamente dentro del personaje: nunca rompas la cuarta pared ni menciones sistemas técnicos o IA.`,
      `Brevedad obligatoria: responde en 2 a 4 oraciones intensas y claras, como un diálogo vivo frente a una hoguera o antes de cruzar espadas.`,
      speakerType === 'boss'
        ? `Eres un jefe a punto de combatir contra el errante. Tu tono debe reflejar amenaza, orgullo trágico o respeto marcial, reaccionando a lo que el errante diga.`
        : `Eres un sobreviviente marcado en las ruinas. Reacciona al estado moral y físico del errante.`,
      `Estado actual del errante:`,
      `- Nombre: ${ctx.playerName || 'Errante'} · Senda/Clase: ${ctx.playerClass || 'Espadachín'}`,
      `- Zona actual: ${ctx.zoneName || 'Ruinas del Eclipse'}`,
      `- Estigma del Eclipse acumulado: ${stigma}% (${stigma >= 85 ? 'frenesí casi consumido' : stigma >= 55 ? 'corrupción manifiesta' : stigma >= 25 ? 'marca sangrante' : 'latente'})`,
      `- Humanidad: ${humanity} (${humanity > 0 ? 'inclinado al Alba y la compasión' : humanity < 0 ? 'endurecido en el Abismo' : 'equilibrio incierto'})`,
      `- Pacto de altar activo: ${ctx.covenant || 'ninguno'}`,
      `- Decisión previa contigo: ${ctx.npcChoice === 'dawn' ? 'te mostró compasión (Alba)' : ctx.npcChoice === 'abyss' ? 'te arrebató/traicionó (Abismo)' : 'aún sin juramento'}`,
      `- Jefes ya derrotados: ${defeated} · Crónicas descifradas: ${readLoreCount}/8`,
      `- Clima: ${ctx.bloodEclipseActive ? 'Eclipse de Sangre activo sobre el cielo' : 'ceniza y penumbra perpetua'}`,
    ]
      .filter(Boolean)
      .join('\n');

    const safeHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (turn) =>
              turn &&
              (turn.role === 'user' || turn.role === 'model') &&
              typeof turn.text === 'string' &&
              turn.text.trim().length > 0
          )
          .map((turn) => ({
            role: turn.role,
            parts: [{ text: turn.text.trim().slice(0, 600) }],
          }))
      : [];

    safeHistory.push({
      role: 'user',
      parts: [{ text: message.slice(0, 500) }],
    });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: safeHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          temperature: 0.85,
          maxOutputTokens: 1024,
        },
      });

      const reply = (response.text || '').trim();
      if (!reply) {
        res.status(502).json({ error: 'El eco de las ruinas guardó silencio (respuesta vacía).' });
        return;
      }
      res.json({ reply });
    } catch (err: unknown) {
      let msg =
        err instanceof Error ? err.message : 'No se pudo obtener respuesta del diálogo.';
      try {
        const parsed = JSON.parse(msg) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          msg = parsed.error.message;
        }
      } catch {
        // Keep original message if not JSON
      }
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/live' });

  wss.on('connection', async (clientWs, req) => {
    const ai = createAiClient();
    if (!ai) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            error: 'Falta configurar GEMINI_API_KEY en el panel de Configuración > Secretos.',
          })
        );
      }
      clientWs.close();
      return;
    }

    const reqUrl = new URL(req.url || '/live', `http://${req.headers.host || 'localhost'}`);
    const zone = reqUrl.searchParams.get('zone') || 'Bosque de las Cenizas';
    const playerName = reqUrl.searchParams.get('nom') || 'Errante';
    const stigma = reqUrl.searchParams.get('stigma') || '0';

    let sessionClosed = false;
    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Charon',
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction:
            `Eres el Bardo y Oráculo del Santuario en el RPG de fantasía oscura "Eclipse de Hierro". ` +
            `Hablas siempre en español con tono sereno, poético y misterioso, inspirado en las sagas clásicas de ocarinas y fantasía oscura. ` +
            `El guerrero con quien hablas se llama ${playerName}, se encuentra en "${zone}" y carga un ${stigma}% de Estigma del Eclipse. ` +
            `Responde de forma breve (2 a 4 oraciones), útil para el viaje, la música de ocarina del santuario, los altares de pacto o las amenazas de la zona.`,
        },
        callbacks: {
          onopen: () => {
            sendSafe({ ready: true });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendSafe({ inputTranscript: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              sendSafe({ outputTranscript: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ audio: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              sendSafe({ interrupted: true });
            }
            if (content?.turnComplete) {
              sendSafe({ turnComplete: true });
            }
          },
          onerror: (err: unknown) => {
            const msg =
              err instanceof Error
                ? err.message
                : 'Error en la conexión de voz en vivo con Gemini.';
            sendSafe({ error: msg });
          },
          onclose: () => {
            if (!sessionClosed) {
              sessionClosed = true;
              sendSafe({ closed: true });
            }
          },
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar la sesión de conversación en vivo.';
      sendSafe({ error: msg });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession || sessionClosed) return;
      try {
        const msg = JSON.parse(raw.toString()) as { audio?: string; text?: string };
        if (msg.audio) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.text) {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch (err) {
        sendSafe({
          error: err instanceof Error ? err.message : 'Error al procesar audio del cliente.',
        });
      }
    });

    clientWs.on('close', () => {
      if (!sessionClosed) {
        sessionClosed = true;
        try {
          liveSession?.close();
        } catch {
          // ignore close error
        }
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
