import { enviarComandoNucleo1000x } from "./neuralBridge";

export interface IntentResult {
  intent:
    | "open_app"
    | "web_search"
    | "play_media"
    | "system_setting"
    | "create_manga"
    | "build_app"
    | "device_status"
    | "chat";
  target?: string;
  query?: string;
  response: string;
  neuralOnline?: boolean;
}

export async function processLiriaCommand(
  rawInput: string,
  hablarEnTermux = true
): Promise<IntentResult> {
  const text = rawInput.trim();
  const lower = text.toLowerCase();

  // 1. Conectar directo con tu Red Neuronal en Termux (Puerto 5050)
  const neuralResp = await enviarComandoNucleo1000x(text, hablarEnTermux);

  if (neuralResp.ok && neuralResp.respuesta) {
    return {
      intent: detectarCategoriaVisual(lower),
      response: neuralResp.respuesta,
      neuralOnline: true,
    };
  }

  // 2. Respaldo local en la APK si Termux está cerrado
  return ejecutarRespaldoLocalAPK(text, lower);
}

function detectarCategoriaVisual(lower: string): IntentResult["intent"] {
  if (/\b(abre|abrir|inicia|ejecuta|entra a|metete a)\b/.test(lower)) {
    return "open_app";
  }
  if (/\b(manga|comic|cómic|viñeta|capitulo)\b/.test(lower)) {
    return "create_manga";
  }
  if (/\b(crea una app|programa|codigo|script|aplicacion)\b/.test(lower)) {
    return "build_app";
  }
  if (/\b(bateria|batería|hora|fecha|brillo|volumen|linterna)\b/.test(lower)) {
    return "device_status";
  }
  if (/\b(busca|google|investiga|youtube)\b/.test(lower)) {
    return "web_search";
  }
  return "chat";
}

function ejecutarRespaldoLocalAPK(
  original: string,
  lower: string
): IntentResult {
  const openMatch = lower.match(
    /^(?:liria\s+|oye\s+)?(?:abre|abrir|inicia|ejecuta)\s+(.+)$/
  );
  if (openMatch) {
    const appName = openMatch[1].trim();
    return {
      intent: "open_app",
      target: appName,
      response: `Intentando abrir ${appName} desde el puente nativo de la APK (Núcleo Termux desconectado).`,
      neuralOnline: false,
    };
  }

  if (lower.startsWith("busca ") || lower.startsWith("googlea ")) {
    const query = original.replace(/^(busca|googlea)\s+/i, "").trim();
    return {
      intent: "web_search",
      query,
      response: `Buscando "${query}" en la web. (Tip: inicia arranque_silencioso.sh en Termux para activar mi red neuronal completa).`,
      neuralOnline: false,
    };
  }

  return {
    intent: "chat",
    response:
      "Mi interfaz APK está activa, pero no detecto tu red neuronal en el puerto 5050. Abre Termux y ejecuta: bash ~/red_neuronal/arranque_silencioso.sh",
    neuralOnline: false,
  };
}
