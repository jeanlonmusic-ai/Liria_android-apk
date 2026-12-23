const NEURAL_API_URL = "http://127.0.0.1:5050";

export interface EstadoNucleo {
  enLinea: boolean;
  mensajeEstado: string;
  bateria?: {
    percentage?: number;
    temperature?: number;
    status?: string;
  };
}

export async function obtenerEstadoNucleo1000x(): Promise<EstadoNucleo> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`${NEURAL_API_URL}/api/estado`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      return {
        enLinea: Boolean(data.ok),
        mensajeEstado: data.estado || "Núcleo 1000x activo en puerto 5050",
        bateria: data.bateria,
      };
    }
  } catch {
    // El servidor en Termux aún no está encendido
  }

  return {
    enLinea: false,
    mensajeEstado:
      "Núcleo Termux desconectado (ejecuta bash ~/red_neuronal/arranque_silencioso.sh)",
  };
}

export async function enviarComandoNucleo1000x(
  texto: string,
  hablarPorVoz = true
): Promise<{ ok: boolean; respuesta: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${NEURAL_API_URL}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texto,
        hablar: hablarPorVoz,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (data.ok && data.respuesta) {
        return { ok: true, respuesta: data.respuesta };
      }
    }
  } catch {
    // Error de red local
  }

  return {
    ok: false,
    respuesta:
      "No pude conectar con el Núcleo 1000x en el puerto 5050. Abre Termux y ejecuta: bash ~/red_neuronal/arranque_silencioso.sh",
  };
}
