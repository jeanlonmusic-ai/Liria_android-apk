import React, { useState, useEffect, useRef } from "react";
import {
  Mic,
  Send,
  Cpu,
  Battery,
  Terminal,
  Sparkles,
  Smartphone,
  ShieldCheck,
  RefreshCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { processLiriaCommand } from "./utils/liriaLogic";
import {
  obtenerEstadoNucleo1000x,
  EstadoNucleo,
} from "./utils/neuralBridge";

interface ChatMessage {
  id: string;
  sender: "user" | "liria";
  text: string;
  time: string;
  neuralOnline?: boolean;
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init-1",
      sender: "liria",
      text: "Hola Jean Loundry. Interfaz APK conectada al puente del Núcleo 1000x (puerto 5050). ¿Qué hacemos hoy?",
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      neuralOnline: true,
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [estadoNucleo, setEstadoNucleo] = useState<EstadoNucleo>({
    enLinea: false,
    mensajeEstado: "Verificando conexión con Termux (5050)...",
  });
  const chatEndRef = useRef<HTMLDivElement>(null);

  const chequearConexion = async () => {
    const est = await obtenerEstadoNucleo1000x();
    setEstadoNucleo(est);
  };

  useEffect(() => {
    chequearConexion();
    const intervalo = setInterval(chequearConexion, 8000);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  const handleSend = async (customText?: string) => {
    const texto = (customText ?? input).trim();
    if (!texto || isLoading) return;

    const hora = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: texto,
      time: hora,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput("");
    setIsLoading(true);

    try {
      const resultado = await processLiriaCommand(texto, voiceEnabled);
      const liriaMsg: ChatMessage = {
        id: `l-${Date.now()}`,
        sender: "liria",
        text: resultado.response,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        neuralOnline: resultado.neuralOnline,
      };
      setMessages((prev) => [...prev, liriaMsg]);
      chequearConexion();
    } finally {
      setIsLoading(false);
    }
  };

  const quickCommands = [
    "Estado del núcleo",
    "Nivel de batería",
    "Qué hora es",
    "Abre YouTube",
    "Crea un capítulo de manga",
    "Automejórate",
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Barra superior con estado en vivo de la Red Neuronal */}
      <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-500/20 border border-sky-400 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-wide flex items-center gap-2">
              LIRIA 1000X
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  estadoNucleo.enLinea ? "bg-emerald-400 animate-pulse" : "bg-rose-500"
                }`}
              />
            </h1>
            <p className="text-xs text-slate-400">
              {estadoNucleo.enLinea
                ? "Núcleo Neuronal Activo (5050)"
                : "Núcleo Termux Desconectado"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {estadoNucleo.bateria?.percentage !== undefined && (
            <div className="flex items-center gap-1 bg-slate-800 px-2.5 py-1 rounded-full text-xs text-emerald-400">
              <Battery className="w-3.5 h-3.5" />
              <span>{estadoNucleo.bateria.percentage}%</span>
            </div>
          )}

          <button
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Activar/Desactivar voz PaolaNeural"
          >
            {voiceEnabled ? (
              <Volume2 className="w-4 h-4 text-sky-400" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>

          <button
            onClick={chequearConexion}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            title="Reconectar puerto 5050"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Banner de aviso si Termux está cerrado */}
      {!estadoNucleo.enLinea && (
        <div className="bg-amber-950/70 border-b border-amber-700/50 px-4 py-2 text-xs text-amber-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Ejecuta en Termux:{" "}
              <code className="bg-black/40 px-1.5 py-0.5 rounded text-amber-300">
                bash ~/red_neuronal/arranque_silencioso.sh
              </code>
            </span>
          </div>
        </div>
      )}

      {/* Comandos rápidos */}
      <div className="px-4 py-2.5 bg-slate-900/50 border-b border-slate-800/80 flex gap-2 overflow-x-auto no-scrollbar">
        {quickCommands.map((cmd) => (
          <button
            key={cmd}
            onClick={() => handleSend(cmd)}
            className="shrink-0 text-xs bg-slate-800 hover:bg-sky-600/30 hover:border-sky-500 border border-slate-700 px-3 py-1.5 rounded-full transition"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Área de conversación */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${
              msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start"
            }`}
          >
            <div
              className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                msg.sender === "user"
                  ? "bg-sky-600 text-white rounded-br-sm"
                  : "bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-sm"
              }`}
            >
              {msg.text}
            </div>
            <div className="flex items-center gap-1.5 mt-1 px-1 text-[11px] text-slate-500">
              <span>{msg.time}</span>
              {msg.sender === "liria" && (
                <span className="flex items-center gap-0.5 text-sky-400">
                  <Sparkles className="w-3 h-3" />
                  {msg.neuralOnline ? "Red Neuronal" : "APK Local"}
                </span>
              )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="text-xs text-sky-400 animate-pulse flex items-center gap-2">
            <Cpu className="w-4 h-4 animate-spin" />
            Procesando en red neuronal...
          </div>
        )}
        <div ref={chatEndRef} />
      </main>

      {/* Barra de entrada */}
      <footer className="bg-slate-900 border-t border-slate-800 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Habla con tu red neuronal Liria..."
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white p-2.5 rounded-xl transition"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </footer>
    </div>
  );
}
