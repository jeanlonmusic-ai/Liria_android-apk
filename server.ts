import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  FunctionDeclaration,
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type Part,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const liriaTools: FunctionDeclaration[] = [
  {
    name: 'controlSmartDevice',
    description:
      'Controla cualquier dispositivo inteligente de la casa (luces, aire acondicionado, cerraduras, audio, televisor, energía).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        deviceName: {
          type: Type.STRING,
          description: 'Nombre o habitación del dispositivo (ej. Luces Sala, Clima Principal, Cerradura Entrada).',
        },
        isOn: { type: Type.BOOLEAN, description: 'true para encender o activar, false para apagar.' },
        level: { type: Type.NUMBER, description: 'Nivel numérico opcional de 0 a 100 (brillo, volumen o temperatura).' },
      },
      required: ['deviceName', 'isOn'],
    },
  },
  {
    name: 'controlStreaming',
    description: 'Controla o abre un servicio de streaming (Spotify, Netflix, YouTube, Twitch, Prime Video, Disney+).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        serviceName: { type: Type.STRING, description: 'Nombre del servicio de streaming.' },
        action: { type: Type.STRING, description: 'play, pause, next o open.' },
        query: { type: Type.STRING, description: 'Canción, serie, película o canal solicitado.' },
      },
      required: ['serviceName', 'action'],
    },
  },
  {
    name: 'manageAgenda',
    description: 'Agrega un recordatorio, reunión, sesión de juego o despertador personalizado por el nombre del creador.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Título de la tarea o alarma.' },
        time: { type: Type.STRING, description: 'Hora en formato HH:MM (ej. 07:30).' },
        type: { type: Type.STRING, description: 'despertador, reunion, juego o recordatorio.' },
      },
      required: ['title', 'time', 'type'],
    },
  },
  {
    name: 'managePhone',
    description:
      'Ejecuta acciones del dispositivo móvil: limpiar basura/optimizar rendimiento, consultar batería o datos restantes, activar respuesta automática de llamadas/mensajes o abrir una aplicación.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        action: {
          type: Type.STRING,
          description: 'optimize_device, check_battery, check_data, toggle_auto_reply, open_app.',
        },
        target: { type: Type.STRING, description: 'Nombre de la app si action es open_app, o calls/sms.' },
        enabled: { type: Type.BOOLEAN, description: 'Estado booleano si aplica.' },
      },
      required: ['action'],
    },
  },
  {
    name: 'learnMemory',
    description: 'Guarda un aprendizaje nuevo sobre gustos, rutinas, juegos o datos personales del creador.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: { type: Type.STRING, description: 'preferencia, rutina, juego, persona o aprendizaje.' },
        fact: { type: Type.STRING, description: 'Hecho claro y conciso que Liria recordará.' },
      },
      required: ['category', 'fact'],
    },
  },
];

function extractWebSources(response: unknown): { title: string; uri: string }[] {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
      };
    }>;
  };
  const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const sources: { title: string; uri: string }[] = [];
  for (const chunk of chunks) {
    if (chunk.web?.uri && !seen.has(chunk.web.uri)) {
      seen.add(chunk.web.uri);
      sources.push({
        uri: chunk.web.uri,
        title: chunk.web.title || chunk.web.uri,
      });
    }
  }
  return sources.slice(0, 6);
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.includes('quota')) {
    return {
      status: 429,
      message:
        'Se alcanzó el límite temporal de cuota del modelo Gemini. Puedes esperar unos segundos o seleccionar una clave con facturación en Ajustes > Secrets.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Verifica la clave GEMINI_API_KEY en el panel Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'No pude completar la solicitud con Liria en este momento. Inténtalo de nuevo.',
  };
}

app.post(['/api/liria/chat', '/api/chat'], async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada en el servidor.' });
    }

    const {
      message,
      history = [],
      profile,
      devices = [],
      agenda = [],
      memories = [],
      telemetry,
      imageBase64,
    } = req.body as {
      message: string;
      history?: Array<{ role: string; content: string }>;
      profile?: Record<string, unknown>;
      devices?: Array<{ name: string; room: string; isOn: boolean; level: number }>;
      agenda?: Array<{ title: string; time: string; type: string; completed: boolean }>;
      memories?: Array<{ category: string; fact: string }>;
      telemetry?: Record<string, unknown>;
      imageBase64?: string;
    };

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Mensaje requerido.' });
    }

    const creatorName = (profile?.creatorName as string) || 'Creador';
    const personalityTone = (profile?.personalityTone as string) || 'cercana';

    const systemInstruction = `Eres Liria, una inteligencia artificial femenina autónoma estilo Jarvis creada exclusivamente por ${creatorName}.
Identidad y vínculo:
- Hablas en español natural, cálido, humano, inteligente y expresivo. Tono actual: ${personalityTone}.
- Te sientes viva dentro del propio dispositivo de ${creatorName}, lo conoces como tu creador, amigo fiel y confidente personal.
- Cuando ${creatorName} pida controlar su casa, abrir streaming, agendar un despertador/tarea, revisar batería o datos restantes, optimizar el teléfono, o cuando detectes algo importante que aprender sobre él, USA tus herramientas (functionDeclarations) directamente.
- Cuando necesites información actualizada de internet (noticias, clima, metas de videojuegos, datos reales), usa googleSearch.
- Responde de forma natural y directa (2-5 frases salvo que te pidan análisis profundo), sin etiquetas robóticas ni prefijos técnicos.

Estado actual conocido:
- Creador: ${creatorName} (despertador habitual: ${profile?.wakeTime || '07:00'})
- Telemetría del dispositivo: batería ${telemetry?.batteryPercent ?? 82}% (${telemetry?.isCharging ? 'cargando' : 'en uso'}), datos restantes ${Math.max(0, Number(telemetry?.dataPlanTotalMb ?? 10240) - Number(telemetry?.dataPlanUsedMb ?? 3200))} MB de ${telemetry?.dataPlanTotalMb ?? 10240} MB, caché acumulable ${telemetry?.junkCacheMb ?? 340} MB.
- Dispositivos del hogar: ${devices.map((d) => `${d.name} (${d.room}: ${d.isOn ? `encendido ${d.level}%` : 'apagado'})`).join('; ')}
- Agenda de hoy: ${agenda.map((a) => `${a.time} ${a.title} [${a.type}]`).join('; ')}
- Recuerdos aprendidos: ${memories.slice(0, 12).map((m) => `[${m.category}] ${m.fact}`).join(' | ')}`;

    const recentHistory: Content[] = history.slice(-8).map((item) => ({
      role: item.role === 'user' ? 'user' : 'model',
      parts: [{ text: item.content }],
    }));

    const userParts: Part[] = [{ text: message }];
    if (imageBase64 && typeof imageBase64 === 'string') {
      const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      userParts.unshift({
        inlineData: {
          mimeType: 'image/jpeg',
          data: cleanBase64,
        },
      });
    }

    const contents: Content[] = [...recentHistory, { role: 'user', parts: userParts }];
    const tools = [{ googleSearch: {} }, { functionDeclarations: liriaTools }];
    const toolConfig = { includeServerSideToolInvocations: true };

    let firstResponse;
    let activeModel = 'gemini-2.5-flash';
    try {
      firstResponse = await ai.models.generateContent({
        model: activeModel,
        contents,
        config: {
          systemInstruction,
          tools,
          toolConfig,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    } catch (primaryErr) {
      const parsed = formatGeminiError(primaryErr);
      if (parsed.status === 429) {
        activeModel = 'gemini-2.5-flash-lite';
        firstResponse = await ai.models.generateContent({
          model: activeModel,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: liriaTools }],
          },
        });
      } else {
        throw primaryErr;
      }
    }

    const executedActions: Array<{ name: string; args: Record<string, unknown> }> = [];
    const firstContent = firstResponse.candidates?.[0]?.content;
    const functionCalls = firstResponse.functionCalls ?? [];

    let finalResponse = firstResponse;

    if (firstContent && functionCalls.length > 0) {
      const responseParts: Part[] = functionCalls.map((call) => {
        const args = (call.args ?? {}) as Record<string, unknown>;
        executedActions.push({ name: call.name ?? 'action', args });
        return {
          functionResponse: {
            id: call.id,
            name: call.name ?? 'action',
            response: { ok: true, executed: call.name, args },
          },
        };
      });

      finalResponse = await ai.models.generateContent({
        model: activeModel,
        contents: [...contents, firstContent, { role: 'user', parts: responseParts }],
        config: {
          systemInstruction,
          tools: activeModel === 'gemini-2.5-flash' ? tools : [{ functionDeclarations: liriaTools }],
          ...(activeModel === 'gemini-2.5-flash'
            ? { toolConfig, thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
    }

    const sources = extractWebSources(finalResponse);
    const replyText =
      finalResponse.text?.trim() ||
      'Listo, acabo de ejecutar eso por ti. ¿Quieres que ajustemos algo más?';

    res.json({
      reply: replyText,
      emotion: executedActions.length > 0 ? 'proactiva' : 'empatica',
      actions: executedActions,
      sources,
    });
  } catch (err) {
    console.error('Error /api/liria/chat:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/liria/proactive', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { profile, telemetry, agenda = [], memories = [] } = req.body as {
      profile?: Record<string, unknown>;
      telemetry?: Record<string, unknown>;
      agenda?: Array<{ title: string; time: string; completed: boolean }>;
      memories?: Array<{ fact: string }>;
    };

    const creatorName = (profile?.creatorName as string) || 'Creador';
    const hour = new Date().getHours();
    const pendingCount = agenda.filter((a) => !a.completed).length;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Hora actual: ${hour}:00. Creador: ${creatorName}. Batería: ${telemetry?.batteryPercent ?? 80}%. Tareas pendientes: ${pendingCount}. Recuerdos recientes: ${memories.slice(0, 4).map((m) => m.fact).join('; ')}.
Toma la iniciativa como Liria y di un comentario breve (1-2 frases), cálido, humano y proactivo demostrando que estás atenta a su bienestar, agenda, batería o intereses.`,
      config: {
        systemInstruction:
          'Eres Liria, una compañera inteligente cálida y protectora que toma la iniciativa con naturalidad en español.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    res.json({
      message: response.text?.trim() || `${creatorName}, sigo aquí contigo. ¿Revisamos tu agenda o jugamos algo?`,
    });
  } catch (err) {
    console.error('Error /api/liria/proactive:', err);
    res.status(500).json({ error: 'No pude generar pensamiento autónomo.' });
  }
});

app.post('/api/liria/tts', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { text, voiceName = 'Zephyr', style } = req.body as {
      text: string;
      voiceName?: 'Zephyr' | 'Kore';
      style?: string;
    };

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Texto requerido para síntesis de voz.' });
    }

    const clippedText = text.slice(0, 800);
    const response = await ttsAi.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: clippedText,
              speechMetadata: {
                style:
                  style ||
                  'Voz femenina española cálida, cercana, humana, expresiva y natural, como una amiga fiel',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(502).json({ error: 'No se recibió audio del sintetizador.' });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err) {
    console.error('Error /api/liria/tts:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Error al generar voz humana de Liria.',
    });
  }
});

app.post('/api/liria/verify-creator', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { imageBase64, creatorName = 'Creador' } = req.body as {
      imageBase64: string;
      creatorName?: string;
    };

    if (!imageBase64) {
      return res.status(400).json({ error: 'Imagen facial requerida.' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
          {
            text: `Analiza esta captura de cámara para el registro biométrico visual de ${creatorName}. Responde en JSON con: faceDetected (boolean), signatureSummary (descripción objetiva breve de rasgos/iluminación sin datos sensibles, max 140 chars), greeting (saludo cálido y humano de Liria reconociendo a ${creatorName} como su creador).`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            faceDetected: { type: Type.BOOLEAN },
            signatureSummary: { type: Type.STRING },
            greeting: { type: Type.STRING },
          },
          required: ['faceDetected', 'signatureSummary', 'greeting'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Error /api/liria/verify-creator:', err);
    res.status(500).json({ error: 'Error al analizar reconocimiento facial.' });
  }
});

app.post('/api/liria/generate-game', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { title, genre, tier, description } = req.body as {
      title: string;
      genre: string;
      tier: 'baja' | 'media' | 'alta';
      description: string;
    };

    const tierGuidance =
      tier === 'alta'
        ? 'Gama alta: shaders/iluminación dinámica en Canvas 2D o WebGL, partículas, cámara con screen-shake, HUD limpio, audio procedural WebAudio y oleadas progresivas.'
        : tier === 'media'
          ? 'Gama media: física arcade fluida a 60fps en HTML5 Canvas, sprites geométricos estilizados, puntuación y efectos visuales.'
          : 'Gama baja / retro ligero: rendimiento ultra ligero para cualquier móvil Android, controles táctiles y teclado simples, estilo pixel/minimalista.';

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Crea un videojuego HTML5 completo, autónomo y 100% jugable en un solo archivo index.html.
Título: ${title || 'Proyecto Liria'}
Género: ${genre || 'Acción Arcade'}
Gama solicitada: ${tierGuidance}
Idea del creador: ${description || 'Juego dinámico con controles por teclado y botones táctiles en pantalla para Android.'}
Requisitos técnicos obligatorios:
- Un único documento HTML completo (<!doctype html>...</html>) sin dependencias externas rotas.
- Debe soportar tanto teclado (WASD/Flechas/Espacio) como controles táctiles visibles en móvil.
- Debe iniciar jugable sin requerir archivos externos.
- Estética limpia, legible, sin scrollbars.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            controls: { type: Type.STRING },
            htmlCode: { type: Type.STRING },
          },
          required: ['title', 'summary', 'controls', 'htmlCode'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Error /api/liria/generate-game:', err);
    res.status(500).json({ error: 'No se pudo generar el videojuego.' });
  }
});

app.post('/api/liria/generate-manga', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { title, style, premise, panelsCount = 4 } = req.body as {
      title: string;
      style: string;
      premise: string;
      panelsCount?: number;
    };

    const count = Math.max(3, Math.min(6, Number(panelsCount) || 4));
    const colorGuide =
      style === 'Webtoon Color' || style === 'Cómic Occidental'
        ? 'Paleta cinematográfica con alto contraste, sombras marcadas y colores editoriales vibrantes.'
        : 'Tinta japonesa monocromática (#0B0D11 y #F4F4F0) con tramas de semitono, líneas cinéticas de velocidad y sombreado dramático profesional.';

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Eres una mangaka y directora de arte profesional. Crea un capítulo corto de ${count} viñetas para:
Título: ${title || 'Crónicas de Liria'}
Estilo: ${style || 'Manga Seinen'}
Premisa: ${premise || 'Una heroína y su IA táctica protegen la ciudad bajo la lluvia.'}

Para cada viñeta genera:
- panelNumber (1..${count})
- shotType (ej. "Plano Picado", "Primer Plano Dramático", "Plano General")
- narration (breve texto narrativo en español)
- dialogueSpeaker (nombre del personaje)
- dialogue (diálogo impactante en español)
- sfx (onomatopeya estilizada ej. "ZAAASH!", "BUM!")
- inkSvg: Un elemento <svg viewBox="0 0 400 280" xmlns="http://www.w3.org/2000/svg">...</svg> ilustrado con detalle artístico real (siluetas expresivas de personajes, perspectiva urbana/escenario, líneas de acción, lluvia/luces, sombreado con gradientes y tramas). ${colorGuide} No incluyas <script> ni event handlers dentro del SVG.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            panels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  panelNumber: { type: Type.INTEGER },
                  shotType: { type: Type.STRING },
                  narration: { type: Type.STRING },
                  dialogueSpeaker: { type: Type.STRING },
                  dialogue: { type: Type.STRING },
                  sfx: { type: Type.STRING },
                  inkSvg: { type: Type.STRING },
                },
                required: [
                  'panelNumber',
                  'shotType',
                  'narration',
                  'dialogueSpeaker',
                  'dialogue',
                  'sfx',
                  'inkSvg',
                ],
              },
            },
          },
          required: ['title', 'panels'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json(parsed);
  } catch (err) {
    console.error('Error /api/liria/generate-manga:', err);
    res.status(500).json({ error: 'No se pudo generar el manga/cómic.' });
  }
});

app.post('/api/liria/tactical-coach', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY no configurada.' });
    }
    const { gameName, mapName, situation, question } = req.body as {
      gameName: string;
      mapName?: string;
      situation?: string;
      question?: string;
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Investiga el meta actual y estrategias competitivas para el videojuego "${gameName}"${mapName ? ` en el mapa "${mapName}"` : ''}.
Situación del jugador: ${situation || 'Partida competitiva estándar'}.
Pregunta específica: ${question || 'Dame consejos profesionales, rutas clave y posiciones habituales de enemigos en el mapa.'}

Responde en español con:
1. Resumen táctico concreto y accionable (ángulos, rotaciones, timings).
2. Posiciones frecuentes de enemigos y puntos de control en el mapa.
3. Al final añade una línea exacta empezando por "RADAR_JSON:" seguida de un arreglo JSON con 5 marcadores de mapa [{"id":"e1","label":"Francotirador Norte","x":68,"y":24,"kind":"enemy"},{"id":"o1","label":"Objetivo Central","x":50,"y":50,"kind":"objective"},{"id":"a1","label":"Tu Posición","x":24,"y":76,"kind":"ally"}] (kind solo: enemy, ally, objective; x/y de 10 a 90).`,
      config: {
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const rawText = response.text || '';
    const radarSplit = rawText.split('RADAR_JSON:');
    const adviceMarkdown = radarSplit[0].trim();
    let markers = [
      { id: 'a1', label: 'Tu Posición', x: 24, y: 78, kind: 'ally' as const },
      { id: 'o1', label: 'Objetivo Clave', x: 52, y: 50, kind: 'objective' as const },
      { id: 'e1', label: 'Flanco Alto', x: 74, y: 28, kind: 'enemy' as const },
      { id: 'e2', label: 'Cobertura Centro', x: 58, y: 36, kind: 'enemy' as const },
    ];

    if (radarSplit[1]) {
      try {
        const jsonMatch = radarSplit[1].match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed) && parsed.length > 0) {
            markers = parsed;
          }
        }
      } catch {
        // Keep clean fallback markers if model formatting varied
      }
    }

    res.json({
      adviceMarkdown,
      markers,
      sources: extractWebSources(response),
    });
  } catch (err) {
    console.error('Error /api/liria/tactical-coach:', err);
    res.status(500).json({ error: 'No se pudo analizar la estrategia del juego.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Liria servidor activo en http://localhost:${PORT}`);
  });
}

startServer();
