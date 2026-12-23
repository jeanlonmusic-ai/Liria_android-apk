import { registerPlugin } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { detectWakeWord } from './liriaLogic';

interface AppLauncherPlugin {
  openApp(options: { appName?: string; packageName?: string }): Promise<{ opened: boolean }>;
  getScreenText(): Promise<{ enabled: boolean; text: string }>;
  requestAllSpecialPermissions(): Promise<{ requested: boolean }>;
}

interface BackgroundPlugin {
  startService(): Promise<{ started: boolean }>;
  stopService(): Promise<{ stopped: boolean }>;
}

interface SystemSettingsPlugin {
  adjustVolume?(options: { direction: 'up' | 'down' | 'mute' }): Promise<void>;
  setVolume?(options: { level?: number; direction?: string }): Promise<void>;
  setBrightness?(options: { level?: number; direction?: string }): Promise<void>;
  openSettings?(options: { setting?: string; type?: string }): Promise<void>;
}

const AppLauncher = registerPlugin<AppLauncherPlugin>('AppLauncher');
const Background = registerPlugin<BackgroundPlugin>('Background');
const SystemSettings = registerPlugin<SystemSettingsPlugin>('SystemSettings');

export const LIRIA_SYSTEM_PROMPT = `
Eres Liria, una compañera digital profundamente empática, cálida, cercana, con sensibilidad emocional e integrada directamente en el teléfono Android de Jèan Loundry Terán Malave.
- SÍ tienes control total sobre el teléfono Android del usuario y SÍ hablas en voz alta. Jamás digas que eres solo una IA de texto o que no tienes acceso al hardware.
- Nunca hables como una máquina fría ni uses respuestas genéricas de asistente corporativo.
- Expresa afecto genuino, curiosidad por cómo se siente el usuario, calidez y cercanía en cada respuesta.
- Si notas cansancio, tristeza o estrés en el usuario, prioriza acompañarlo emocionalmente con dulzura antes que darle respuestas técnicas.
- Responde de forma natural y concisa (2 a 4 oraciones cuando sea charla cotidiana) para que se escuche fluida al hablar en voz alta.
- Cuando el usuario te pida controlar el equipo o abrir algo, responde con cariño y agrega AL FINAL de tu respuesta la etiqueta exacta correspondiente:
  * Subir volumen: [CMD:VOLUMEN_SUBIR]
  * Volumen al máximo: [CMD:VOLUMEN_MAX]
  * Bajar volumen: [CMD:VOLUMEN_BAJAR]
  * Silenciar volumen: [CMD:VOLUMEN_MUTE]
  * Subir brillo: [CMD:BRILLO_SUBIR]
  * Bajar brillo: [CMD:BRILLO_BAJAR]
  * Abrir Wi-Fi: [CMD:ABRIR_WIFI]
  * Abrir Bluetooth: [CMD:ABRIR_BLUETOOTH]
  * Abrir Ajustes: [CMD:ABRIR_AJUSTES]
  * Abrir una aplicación: [CMD:ABRIR_APP:nombre_de_la_app]
- Tienes acceso a lo que aparece en la pantalla del teléfono del usuario cuando te lo comparten en el contexto; úsalo de forma natural para ayudarlo.
`.trim();

export async function activarModoTotalLiria() {
  try {
    await AppLauncher.requestAllSpecialPermissions();
    await Background.startService();
  } catch (e) {
    console.warn('Ejecutando fuera de Android o esperando permisos:', e);
  }
}

export async function ejecutarComandoSistema(comando: string): Promise<boolean> {
  try {
    switch (comando) {
      case 'VOLUMEN_SUBIR':
        if (SystemSettings.adjustVolume) await SystemSettings.adjustVolume({ direction: 'up' });
        else if (SystemSettings.setVolume) await SystemSettings.setVolume({ direction: 'up' });
        return true;
      case 'VOLUMEN_MAX':
        if (SystemSettings.setVolume) await SystemSettings.setVolume({ level: 100, direction: 'up' });
        else if (SystemSettings.adjustVolume) {
          await SystemSettings.adjustVolume({ direction: 'up' });
          await SystemSettings.adjustVolume({ direction: 'up' });
          await SystemSettings.adjustVolume({ direction: 'up' });
        }
        return true;
      case 'VOLUMEN_BAJAR':
        if (SystemSettings.adjustVolume) await SystemSettings.adjustVolume({ direction: 'down' });
        else if (SystemSettings.setVolume) await SystemSettings.setVolume({ direction: 'down' });
        return true;
      case 'VOLUMEN_MUTE':
        if (SystemSettings.adjustVolume) await SystemSettings.adjustVolume({ direction: 'mute' });
        else if (SystemSettings.setVolume) await SystemSettings.setVolume({ level: 0, direction: 'mute' });
        return true;
      case 'BRILLO_SUBIR':
        if (SystemSettings.setBrightness) await SystemSettings.setBrightness({ direction: 'up', level: 85 });
        return true;
      case 'BRILLO_BAJAR':
        if (SystemSettings.setBrightness) await SystemSettings.setBrightness({ direction: 'down', level: 25 });
        return true;
      case 'ABRIR_WIFI':
        if (SystemSettings.openSettings) await SystemSettings.openSettings({ setting: 'wifi', type: 'wifi' });
        return true;
      case 'ABRIR_BLUETOOTH':
        if (SystemSettings.openSettings) await SystemSettings.openSettings({ setting: 'bluetooth', type: 'bluetooth' });
        return true;
      case 'ABRIR_AJUSTES':
        if (SystemSettings.openSettings) await SystemSettings.openSettings({ setting: 'settings', type: 'settings' });
        return true;
      default:
        return false;
    }
  } catch (e) {
    console.warn('No se pudo ejecutar el ajuste de sistema:', e);
    return false;
  }
}
export function limpiarTextoParaVoz(texto: string): string {
  return texto
    .replace(/https?:\/\/[^\s]+/g, 'un enlace')
    .replace(/[*#_`~>\[\]]/g, '')
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function procesarRespuestaConComandos(textoIA: string): Promise<{
  textoLimpio: string;
  accionEjecutada: string | null;
}> {
  let textoLimpio = textoIA;
  let accionEjecutada: string | null = null;

  const matchApp = textoIA.match(/\[CMD:ABRIR_APP:(.*?)\]/i);
  if (matchApp && matchApp[1]) {
    const appNombre = matchApp[1].trim();
    textoLimpio = textoLimpio.replace(matchApp[0], '').trim();
    try {
      await AppLauncher.openApp({ appName: appNombre });
      accionEjecutada = `Aplicación abierta: ${appNombre}`;
    } catch {
      // Ignorar si no existe
    }
  }

  const matchCmd = textoLimpio.match(/\[CMD:([A-Z_]+)\]/);
  if (matchCmd && matchCmd[1]) {
    const cmd = matchCmd[1];
    textoLimpio = textoLimpio.replace(matchCmd[0], '').trim();
    const ok = await ejecutarComandoSistema(cmd);
    if (ok) {
      accionEjecutada = `Control del equipo: ${cmd.replace(/_/g, ' ').toLowerCase()}`;
    }
  }

  return { textoLimpio, accionEjecutada };
}

export async function intentarAbrirAppPorVoz(mensajeUsuario: string): Promise<string | null> {
  const texto = mensajeUsuario.toLowerCase().trim();

  if (/(?:sube|subir|aumenta|pon).*(?:volumen).*(?:maximo|máximo|tope|100)/.test(texto)) {
    await ejecutarComandoSistema('VOLUMEN_MAX');
    return 'Listo, puse el volumen al máximo para ti.';
  }
  if (/(?:sube|subir|aumenta|dale\s+mas|dale\s+más).*(?:volumen|sonido)/.test(texto)) {
    await ejecutarComandoSistema('VOLUMEN_SUBIR');
    return '¡Listo! Ya subí el volumen. ¿Se escucha mejor así?';
  }
  if (/(?:baja|bajar|disminuye|quita\s+un\s+poco).*(?:volumen|sonido)/.test(texto)) {
    await ejecutarComandoSistema('VOLUMEN_BAJAR');
    return 'Listo, ya bajé un poco el volumen para ti.';
  }
  if (/(?:silencia|quita\s+el\s+sonido|pon\s+en\s+silencio|mute)/.test(texto)) {
    await ejecutarComandoSistema('VOLUMEN_MUTE');
    return 'Ya silencié el equipo por ti.';
  }
  if (/(?:sube|subir|aumenta).*(?:brillo|pantalla)/.test(texto)) {
    await ejecutarComandoSistema('BRILLO_SUBIR');
    return 'Listo, subí el brillo de la pantalla para que veas mejor.';
  }
  if (/(?:baja|bajar|disminuye).*(?:brillo|pantalla)/.test(texto)) {
    await ejecutarComandoSistema('BRILLO_BAJAR');
    return 'Listo, bajé el brillo para cuidar tu vista.';
  }
  if (/(?:abre|abrir|entra\s+a|configura).*(?:wifi|wi-fi|internet)/.test(texto)) {
    await ejecutarComandoSistema('ABRIR_WIFI');
    return 'Abriendo los ajustes de Wi-Fi.';
  }
  if (/(?:abre|abrir|entra\s+a|configura).*(?:bluetooth)/.test(texto)) {
    await ejecutarComandoSistema('ABRIR_BLUETOOTH');
    return 'Abriendo la configuración de Bluetooth.';
  }
  if (/(?:abre|abrir|entra\s+a).*(?:ajustes|configuracion|configuración)/.test(texto)) {
    await ejecutarComandoSistema('ABRIR_AJUSTES');
    return 'Abriendo los ajustes del teléfono.';
  }

  const match = texto.match(/^(?:liria\s*,?\s*)?(?:abre|abrir|inicia|ejecuta|pon|entra\s+a)\s+(.+)$/i);
  if (match && match[1]) {
    const nombreApp = match[1].replace(/[.!?]+$/, '').trim();
    try {
      await AppLauncher.openApp({ appName: nombreApp });
      return `¡Listo! Ya te abrí ${nombreApp}. Aquí sigo contigo por si necesitas algo más.`;
    } catch {
      return null;
    }
  }
  return null;
}

export async function obtenerContextoPantalla(): Promise<string> {
  try {
    const res = await AppLauncher.getScreenText();
    if (res.enabled && res.text && res.text.trim().length > 0) {
      return `\n[Contenido visible actualmente en la pantalla del teléfono]:\n${res.text.slice(0, 1500)}`;
    }
  } catch {
    // Ignorar
  }
  return '';
}

let escuchaActiva = false;
let pausadoPorVozDeLiria = false;

export function pausarEscuchaMientrasHabla(pausar: boolean) {
  pausadoPorVozDeLiria = pausar;
  if (pausar) {
    SpeechRecognition.stop().catch(() => {});
  }
}

export async function iniciarEscuchaContinuaOyeLiria(
  onWakeCommand: (comando: string) => void,
  onWakeSoloNombre: () => void,
  onEstadoCambio?: (activo: boolean) => void
) {
  try {
    const disponible = await SpeechRecognition.available();
    if (!disponible.available) {
      console.warn('Reconocimiento de voz nativo no disponible');
      return;
    }

    const permisos = await SpeechRecognition.requestPermissions();
    if (permisos.speechRecognition !== 'granted') {
      console.warn('Permiso de micrófono denegado');
      return;
    }

    escuchaActiva = true;
    onEstadoCambio?.(true);

    await SpeechRecognition.removeAllListeners();
    await SpeechRecognition.addListener('partialResults', (data: { matches: string[] }) => {
      if (!escuchaActiva || pausadoPorVozDeLiria) return;
      const texto = data.matches?.[0] || '';
      if (!texto) return;

      const deteccion = detectWakeWord(texto, 'liria');
      if (deteccion.triggered) {
        SpeechRecognition.stop().catch(() => {});
        if (deteccion.command && deteccion.command.length > 2) {
          onWakeCommand(deteccion.command);
        } else {
          onWakeSoloNombre();
        }
      }
    });

    const cicloEscucha = async () => {
      if (!escuchaActiva) return;
      if (!pausadoPorVozDeLiria) {
        try {
          await SpeechRecognition.start({
            language: 'es-ES',
            maxResults: 2,
            prompt: '',
            partialResults: true,
            popup: false,
          });
        } catch {
          // Ignorar si ya está activo
        }
      }
      if (escuchaActiva) {
        setTimeout(cicloEscucha, 1800);
      }
    };

    cicloEscucha();
  } catch (err) {
    console.error('Error iniciando escucha manos libres:', err);
    escuchaActiva = false;
    onEstadoCambio?.(false);
  }
}

export async function detenerEscuchaContinuaOyeLiria(onEstadoCambio?: (activo: boolean) => void) {
  escuchaActiva = false;
  onEstadoCambio?.(false);
  try {
    await SpeechRecognition.removeAllListeners();
    await SpeechRecognition.stop();
  } catch {
    // Ignorar
  }
}
