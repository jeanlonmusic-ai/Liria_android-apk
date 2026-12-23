import { consultarNucleo1000x } from './neuralBridge';

export interface WakeWordResult {
  triggered: boolean;
  command: string;
}

export function detectWakeWord(transcript: string, wakeWord = 'liria'): WakeWordResult {
  const normalized = transcript
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const target = wakeWord
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (!normalized || !target) {
    return { triggered: false, command: '' };
  }

  // Tolera saludos previos y variaciones fonéticas comunes del micrófono (liria, lyria, lidia)
  const wordPattern = target === 'liria' ? '(?:liria|lyria|lidia|lirya)' : target;
  const regex = new RegExp(
    `(?:^|\\b)(?:(?:oye|hola|hey|dime|escucha|buenos\\s+dias|buenas\\s+tardes|buenas\\s+noches)\\s+)?${wordPattern}\\b[,.:;!?\\s]*(.*)$`,
    'i'
  );
  const match = normalized.match(regex);
  if (!match) {
    return { triggered: false, command: '' };
  }

  return {
    triggered: true,
    command: (match[1] ?? '').trim(),
  };
}

export function detectUserMood(transcript: string): 'cansado' | 'estresado' | 'feliz' | 'neutral' {
  const text = transcript
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/(cansad|agotad|sueno|dormir|fatiga|sin\s+energia|exhaust)/.test(text)) {
    return 'cansado';
  }
  if (/(estres|ansios|triste|mal|preocupad|agobiad|llorar|deprimid|frustrad)/.test(text)) {
    return 'estresado';
  }
  if (/(feliz|content|genial|excelente|alegre|emocionad|logre|super\s+bien)/.test(text)) {
    return 'feliz';
  }
  return 'neutral';
}

export function classifyBatteryAlert(levelPercent: number, isCharging: boolean): {
  status: 'critico' | 'bajo' | 'optimo' | 'cargando';
  message: string;
} {
  const clamped = Math.max(0, Math.min(100, Math.round(levelPercent)));
  if (isCharging) {
    return {
      status: 'cargando',
      message: `Cargando al ${clamped}%. Energía estable.`,
    };
  }
  if (clamped <= 15) {
    return {
      status: 'critico',
      message: `Batería crítica (${clamped}%). Conviene activar ahorro extremo.`,
    };
  }
  if (clamped <= 30) {
    return {
      status: 'bajo',
      message: `Batería al ${clamped}%. Sugiero reducir brillo y procesos en segundo plano.`,
    };
  }
  return {
    status: 'optimo',
    message: `Batería al ${clamped}%. Autonomía saludable.`,
  };
}

export function formatDataRemaining(totalMb: number, usedMb: number): {
  remainingMb: number;
  remainingGbFormatted: string;
  usedPercent: number;
} {
  const safeTotal = Math.max(1, totalMb);
  const safeUsed = Math.max(0, Math.min(safeTotal, usedMb));
  const remainingMb = Math.max(0, safeTotal - safeUsed);
  const remainingGb = remainingMb / 1024;
  const usedPercent = Math.round((safeUsed / safeTotal) * 100);
  return {
    remainingMb,
    remainingGbFormatted: remainingGb >= 1 ? `${remainingGb.toFixed(2)} GB` : `${Math.round(remainingMb)} MB`,
    usedPercent,
  };
}

export function calculateOptimizationGain(cacheMb: number, backgroundApps: number): {
  freedMb: number;
  ramBoostPercent: number;
} {
  const safeCache = Math.max(0, cacheMb);
  const safeApps = Math.max(0, backgroundApps);
  const freedMb = Math.round(safeCache * 0.92 + safeApps * 38);
  const ramBoostPercent = Math.min(48, Math.max(6, Math.round(safeApps * 4.5 + safeCache / 95)));
  return { freedMb, ramBoostPercent };
}

export function computeVoiceSimilarity(sampleA: number[], sampleB: number[]): number {
  const len = Math.min(sampleA.length, sampleB.length);
  if (len === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i++) {
    const a = sampleA[i];
    const b = sampleB[i];
    dot += a * b;
    magA += a * a;
    magB += b * b;
  }
  if (magA === 0 || magB === 0) return 0;
  const similarity = dot / (Math.sqrt(magA) * Math.sqrt(magB));
  return Math.max(0, Math.min(100, Math.round(similarity * 100)));
}

export function sanitizeSlug(input: string): string {
  const cleaned = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'liria-proyecto';
}

export interface TacticalMarker {
  id: string;
  label: string;
  x: number;
  y: number;
  kind: 'enemy' | 'ally' | 'objective';
}

export function clampTacticalMarkers(markers: TacticalMarker[]): TacticalMarker[] {
  return markers.map((m) => ({
    ...m,
    x: Math.max(6, Math.min(94, Math.round(m.x))),
    y: Math.max(6, Math.min(94, Math.round(m.y))),
  }));
}

export interface LiriaCommandResult {
  reply: string;
  respuesta: string;
  action?: string;
  ok: boolean;
  source: 'neural' | 'local';
}

export async function processLiriaCommand(
  command: string,
  hablar: boolean = false
): Promise<LiriaCommandResult> {
  const clean = (command || '').trim();
  if (!clean) {
    return {
      ok: false,
      reply: 'Dime qué necesitas que haga.',
      respuesta: 'Dime qué necesitas que haga.',
      source: 'local',
    };
  }

  const res = await consultarNucleo1000x(clean, hablar);
  return {
    ok: res.ok,
    reply: res.respuesta,
    respuesta: res.respuesta,
    source: res.ok ? 'neural' : 'local',
  };
}
