export type NavSection = 'core' | 'home' | 'studio' | 'tactical' | 'android';

export type PersonalityTone = 'cercana' | 'analitica' | 'protectora';

export interface CreatorProfile {
  creatorName: string;
  voiceSignature: string;
  voiceSpectrum: number[];
  faceSignature: string;
  faceVerifiedAt?: string;
  wakeTime: string;
  personalityTone: PersonalityTone;
  proactiveMode: boolean;
  backgroundWakeWord: boolean;
  voiceName: 'Zephyr' | 'Kore';
}

export interface MemoryFact {
  id: string;
  category: 'preferencia' | 'rutina' | 'juego' | 'persona' | 'aprendizaje';
  fact: string;
  confidence: number;
  createdAt: string;
}

export interface SmartDevice {
  id: string;
  name: string;
  room: string;
  category: 'luz' | 'clima' | 'seguridad' | 'audio' | 'tv' | 'energia';
  isOn: boolean;
  level: number;
  detail: string;
}

export interface StreamingService {
  id: string;
  name: string;
  category: 'Música' | 'Series y Cine' | 'Directos';
  status: 'Conectado' | 'Reproduciendo' | 'En espera';
  nowPlaying: string;
  launchUrl: string;
}

export interface AgendaItem {
  id: string;
  title: string;
  time: string;
  type: 'despertador' | 'reunion' | 'juego' | 'recordatorio';
  completed: boolean;
}

export interface ChatSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'liria';
  content: string;
  emotion?: string;
  timestamp: string;
  sources?: ChatSource[];
  actionsTaken?: string[];
}

export interface PhoneTelemetry {
  batteryPercent: number;
  isCharging: boolean;
  networkType: string;
  downlinkMbps: number;
  dataPlanTotalMb: number;
  dataPlanUsedMb: number;
  junkCacheMb: number;
  backgroundApps: number;
  autoReplyCalls: boolean;
  autoReplySms: boolean;
  autoReplyRule: string;
}

export interface GeneratedGame {
  id: string;
  title: string;
  genre: string;
  tier: 'baja' | 'media' | 'alta';
  summary: string;
  controls: string;
  htmlCode: string;
  createdAt: string;
}

export interface MangaPanel {
  panelNumber: number;
  shotType: string;
  narration: string;
  dialogueSpeaker: string;
  dialogue: string;
  sfx: string;
  inkSvg: string;
}

export interface GeneratedManga {
  id: string;
  title: string;
  style: 'Manga Seinen' | 'Manga Shonen' | 'Cómic Occidental' | 'Webtoon Color';
  premise: string;
  panels: MangaPanel[];
  createdAt: string;
}

export interface TacticalReport {
  id: string;
  gameName: string;
  mapName: string;
  adviceMarkdown: string;
  enemyPositionsSummary: string;
  markers: {
    id: string;
    label: string;
    x: number;
    y: number;
    kind: 'enemy' | 'ally' | 'objective';
  }[];
  sources: ChatSource[];
  createdAt: string;
}
