import {
  AgendaItem,
  ChatMessage,
  CreatorProfile,
  GeneratedGame,
  GeneratedManga,
  MemoryFact,
  PhoneTelemetry,
  SmartDevice,
  StreamingService,
  TacticalReport,
} from '../types/liria';

export const DEFAULT_PROFILE: CreatorProfile = {
  creatorName: 'Jèan Loundry Terán Malave',
  voiceSignature: 'Pendiente de registro vocal',
  voiceSpectrum: [],
  faceSignature: 'Pendiente de registro facial',
  wakeTime: '07:00',
  personalityTone: 'cercana',
  proactiveMode: true,
  backgroundWakeWord: true,
  voiceName: 'Zephyr',
};

export const DEFAULT_DEVICES: SmartDevice[] = [
  { id: 'dev-1', name: 'Luces Principales', room: 'Sala', category: 'luz', isOn: true, level: 74, detail: 'Luz cálida 3000K' },
  { id: 'dev-2', name: 'Climatización Central', room: 'Sala', category: 'clima', isOn: true, level: 22, detail: '22 °C · Modo Eco' },
  { id: 'dev-3', name: 'Cerradura Entrada', room: 'Acceso', category: 'seguridad', isOn: true, level: 100, detail: 'Cerrojo activo' },
  { id: 'dev-4', name: 'Barra de Audio', room: 'Estudio', category: 'audio', isOn: false, level: 48, detail: 'En espera' },
  { id: 'dev-5', name: 'Televisor OLED 65"', room: 'Sala', category: 'tv', isOn: false, level: 40, detail: 'HDMI 1 listo' },
  { id: 'dev-6', name: 'Iluminación Nocturna', room: 'Habitación', category: 'luz', isOn: true, level: 25, detail: 'Atenuado suave' },
];

export const DEFAULT_STREAMING: StreamingService[] = [
  { id: 'st-1', name: 'Spotify', category: 'Música', status: 'Conectado', nowPlaying: 'Synthwave Focus Mix', launchUrl: 'https://spotify.com' },
  { id: 'st-2', name: 'YouTube', category: 'Directos', status: 'Conectado', nowPlaying: 'Canal de tecnología y devlogs', launchUrl: 'https://youtube.com' },
  { id: 'st-3', name: 'Netflix', category: 'Series y Cine', status: 'En espera', nowPlaying: 'Continuar viendo · Episodio 4', launchUrl: 'https://netflix.com' },
  { id: 'st-4', name: 'Twitch', category: 'Directos', status: 'En espera', nowPlaying: 'Streams competitivos en vivo', launchUrl: 'https://twitch.tv' },
  { id: 'st-5', name: 'Prime Video', category: 'Series y Cine', status: 'En espera', nowPlaying: 'Lista de favoritos', launchUrl: 'https://primevideo.com' },
  { id: 'st-6', name: 'Disney+', category: 'Series y Cine', status: 'En espera', nowPlaying: 'Catálogo guardado', launchUrl: 'https://disneyplus.com' },
];

export const DEFAULT_AGENDA: AgendaItem[] = [
  { id: 'ag-1', title: 'Despertar con saludo personalizado', time: '07:00', type: 'despertador', completed: true },
  { id: 'ag-2', title: 'Revisión de proyectos y mensajes prioritarios', time: '10:30', type: 'reunion', completed: false },
  { id: 'ag-3', title: 'Sesión de entrenamiento táctico y juego', time: '19:00', type: 'juego', completed: false },
];

export const DEFAULT_MEMORIES: MemoryFact[] = [
  {
    id: 'mem-1',
    category: 'persona',
    fact: 'Mi creador se llama Jèan Loundry Terán Malave y valora respuestas honestas, cercanas y directas.',
    confidence: 0.99,
    createdAt: '2026-12-14T08:00:00Z',
  },
  {
    id: 'mem-2',
    category: 'preferencia',
    fact: 'Prefieres iluminación cálida por la noche en la sala y música ambiental mientras trabajas.',
    confidence: 0.91,
    createdAt: '2026-12-14T09:15:00Z',
  },
  {
    id: 'mem-3',
    category: 'juego',
    fact: 'Te interesa mejorar el posicionamiento táctico y recibir alertas breves sin tapar la pantalla.',
    confidence: 0.89,
    createdAt: '2026-12-14T11:30:00Z',
  },
];

export const DEFAULT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-welcome',
    role: 'liria',
    content:
      'Hola Jèan Loundry, ya estoy despierta y conectada contigo. Puedo hablar contigo en voz alta, controlar el volumen o las aplicaciones de tu teléfono, cuidar tu agenda o abrir el estudio creativo. ¿Por dónde empezamos hoy?',
    emotion: 'cercana',
    timestamp: 'Ahora',
  },
];

export const DEFAULT_TELEMETRY: PhoneTelemetry = {
  batteryPercent: 84,
  isCharging: false,
  networkType: '4G / Wi-Fi',
  downlinkMbps: 42,
  dataPlanTotalMb: 15360,
  dataPlanUsedMb: 4820,
  junkCacheMb: 386,
  backgroundApps: 7,
  autoReplyCalls: false,
  autoReplySms: false,
  autoReplyRule: 'Jèan Loundry está ocupado en este momento; Liria te avisará apenas se libere.',
};
export const SAMPLE_GAME_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Pulso Orbital — Demo Liria</title>
  <style>
    html,body{margin:0;height:100%;background:#0B0D11;color:#F1F3F7;font-family:system-ui,sans-serif;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center}
    canvas{border:1px solid rgba(212,168,83,.35);border-radius:12px;background:#10141D;max-width:96vw;max-height:76vh;touch-action:none}
    .hud{display:flex;gap:20px;margin-bottom:10px;font-size:14px;font-variant-numeric:tabular-nums}
    .controls{margin-top:10px;display:flex;gap:10px}
    button{background:#1B2230;color:#F1F3F7;border:1px solid rgba(255,255,255,.12);padding:8px 16px;border-radius:8px;font-size:14px;cursor:pointer}
    button:active{background:#D4A853;color:#0B0D11}
  </style>
</head>
<body>
  <div class="hud"><span>Puntos: <strong id="score">0</strong></span><span>Vidas: <strong id="lives">3</strong></span></div>
  <canvas id="c" width="520" height="320"></canvas>
  <div class="controls">
    <button id="left">Izquierda</button>
    <button id="fire">Pulso</button>
    <button id="right">Derecha</button>
  </div>
  <script>
    const c=document.getElementById('c'),ctx=c.getContext('2d');
    let px=260,score=0,lives=3,bullets=[],enemies=[],keys={};
    function spawn(){enemies.push({x:24+Math.random()*(c.width-48),y:-14,v:1.1+Math.random()*1.2});}
    setInterval(spawn,1100);
    function shoot(){bullets.push({x:px,y:c.height-34});}
    window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Space')shoot();});
    window.addEventListener('keyup',e=>{keys[e.code]=false;});
    document.getElementById('left').ontouchstart=document.getElementById('left').onmousedown=()=>keys.Left=true;
    document.getElementById('left').ontouchend=document.getElementById('left').onmouseup=()=>keys.Left=false;
    document.getElementById('right').ontouchstart=document.getElementById('right').onmousedown=()=>keys.Right=true;
    document.getElementById('right').ontouchend=document.getElementById('right').onmouseup=()=>keys.Right=false;
    document.getElementById('fire').onclick=shoot;
    function loop(){
      if(keys.ArrowLeft||keys.KeyA||keys.Left)px=Math.max(20,px-4.5);
      if(keys.ArrowRight||keys.KeyD||keys.Right)px=Math.min(c.width-20,px+4.5);
      ctx.fillStyle='#10141D';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#D4A853';ctx.beginPath();ctx.moveTo(px,c.height-32);ctx.lineTo(px-14,c.height-10);ctx.lineTo(px+14,c.height-10);ctx.closePath();ctx.fill();
      bullets=bullets.filter(b=>{b.y-=6;ctx.fillStyle='#F5D08A';ctx.fillRect(b.x-2,b.y,4,10);return b.y>-10;});
      enemies=enemies.filter(en=>{
        en.y+=en.v;
        ctx.fillStyle='#E05A5A';ctx.beginPath();ctx.arc(en.x,en.y,11,0,Math.PI*2);ctx.fill();
        for(let i=bullets.length-1;i>=0;i--){
          if(Math.hypot(bullets[i].x-en.x,bullets[i].y-en.y)<14){bullets.splice(i,1);score+=10;document.getElementById('score').textContent=score;return false;}
        }
        if(en.y>c.height){lives=Math.max(0,lives-1);document.getElementById('lives').textContent=lives;if(lives===0){score=0;lives=3;document.getElementById('score').textContent=0;document.getElementById('lives').textContent=3;}return false;}
        return true;
      });
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`;

export const DEFAULT_GAME: GeneratedGame = {
  id: 'game-seed-1',
  title: 'Pulso Orbital',
  genre: 'Arcade Espacial',
  tier: 'media',
  summary: 'Defiende el sector orbital interceptando drones hostiles con controles táctiles y teclado.',
  controls: 'Flechas / A-D para mover · Espacio o botón Pulso para disparar',
  htmlCode: SAMPLE_GAME_HTML,
  createdAt: '2026-12-14T12:00:00Z',
};

export const DEFAULT_MANGA: GeneratedManga = {
  id: 'manga-seed-1',
  title: 'Centinela de Lluvia',
  style: 'Manga Seinen',
  premise: 'Bajo la tormenta nocturna, el protagonista detecta una anomalía en el distrito central con la ayuda de Liria.',
  createdAt: '2026-12-14T12:10:00Z',
  panels: [
    {
      panelNumber: 1,
      shotType: 'Plano General Nocturno',
      narration: '02:14 AM · La ciudad entera dormía bajo la estática de la lluvia.',
      dialogueSpeaker: 'Liria',
      dialogue: 'Detecto tres señales no autorizadas cruzando el puente sur. Ten cuidado.',
      sfx: 'SHHHHH...',
      inkSvg: `<svg viewBox="0 0 400 280" xmlns="http://w3.org"><rect width="400" height="280" fill="#0E1117"/><circle cx="318" cy="52" r="24" fill="#F4F2EC"/><rect x="20" y="108" width="58" height="172" fill="#171B24"/><rect x="90" y="72" width="72" height="208" fill="#12161E"/><rect x="252" y="58" width="88" height="222" fill="#141821"/></svg>`,
    },
    {
      panelNumber: 2,
      shotType: 'Primer Plano Intenso',
      narration: 'El comunicador vibró en su oído con calma absoluta.',
      dialogueSpeaker: 'Jèan Loundry',
      dialogue: 'Perfecto, Liria. Marca las salidas en el visor y sincroniza el salto.',
      sfx: '¡BEEP!',
      inkSvg: `<svg viewBox="0 0 400 280" xmlns="http://w3.org"><rect width="400" height="280" fill="#F2EFE8"/><circle cx="204" cy="133" r="6" fill="#D4A853"/></svg>`,
    },
  ],
};

export const DEFAULT_TACTICAL: TacticalReport = {
  id: 'tac-seed-1',
  gameName: 'Valorant / FPS Táctico',
  mapName: 'Ascent — Sitio A',
  adviceMarkdown:
    'Mantén control de Medio antes de comprometer la entrada por A Principal. Usa utilidad para negar la línea del francotirador en Cielo y fuerza la rotación por Jardín.',
  enemyPositionsSummary: 'Alta probabilidad de vigía en Cielo A y ángulo cerrado detrás de Generador.',
  markers: [
    { id: 'a1', label: 'Tu Entrada (Main A)', x: 22, y: 78, kind: 'ally' },
    { id: 'o1', label: 'Zona de Spike', x: 54, y: 52, kind: 'objective' },
    { id: 'e1', label: 'Vigía Cielo A', x: 74, y: 26, kind: 'enemy' },
  ],
  sources: [],
  createdAt: '2026-12-14T12:20:00Z',
};

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota limits cleanly
  }
}
