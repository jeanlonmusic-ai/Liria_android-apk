const NEURAL_BASE_URL = 'http://127.0.0.1:5050';

export interface NeuralStatus {
  online: boolean;
  estado: string;
  bateria?: Record<string, any>;
}

export async function obtenerEstadoNucleo1000x(): Promise<NeuralStatus> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch(`${NEURAL_BASE_URL}/api/estado`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return { online: false, estado: 'Desconectada (Inicia Termux)' };
    }
    const data = await res.json();
    return {
      online: Boolean(data.ok),
      estado: data.estado || 'Núcleo 1000x activo en Termux',
      bateria: data.bateria || {},
    };
  } catch {
    return { online: false, estado: 'Desconectada (Inicia Termux)' };
  }
}

export async function consultarNucleo1000x(
  texto: string,
  hablar: boolean = false
): Promise<{ ok: boolean; respuesta: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const res = await fetch(`${NEURAL_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        texto,
        message: texto,
        hablar,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        ok: false,
        respuesta: 'Error de comunicación con el núcleo neuronal en Termux.',
      };
    }

    const data = await res.json();
    return {
      ok: Boolean(data.ok),
      respuesta: data.respuesta || 'Orden procesada por el núcleo.',
    };
  } catch {
    return {
      ok: false,
      respuesta:
        'No pude conectar con Liria en Termux (puerto 5050). Abre Termux y ejecuta: bash ~/red_neuronal/arranque_silencioso.sh',
    };
  }
}

export const checkNeuralStatus = obtenerEstadoNucleo1000x;
export const sendToNeuralNetwork = consultarNucleo1000x;
