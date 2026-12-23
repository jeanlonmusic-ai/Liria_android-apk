import React, { useRef, useState } from 'react';
import { Maximize2, Mic, Minimize2, Send, Volume2, X } from 'lucide-react';
import { PhoneTelemetry, TacticalReport } from '../types/liria';
import { formatDataRemaining } from '../utils/liriaLogic';

interface FloatingOverlayProps {
  open: boolean;
  onClose: () => void;
  creatorName: string;
  telemetry: PhoneTelemetry;
  tactical: TacticalReport;
  lastReply: string;
  onQuickSend: (text: string) => Promise<void>;
  onSpeak: (text: string) => void;
  onVoiceTrigger: () => void;
  isBusy: boolean;
}

export const FloatingOverlay: React.FC<FloatingOverlayProps> = ({
  open,
  onClose,
  creatorName,
  telemetry,
  tactical,
  lastReply,
  onQuickSend,
  onSpeak,
  onVoiceTrigger,
  isBusy,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [input, setInput] = useState('');
  const [pos, setPos] = useState(() => ({
    x: typeof window !== 'undefined' && window.innerWidth >= 768 ? Math.max(24, window.innerWidth - 368) : 12,
    y: 78,
  }));
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!open) return null;

  const dataInfo = formatDataRemaining(telemetry.dataPlanTotalMb, telemetry.dataPlanUsedMb);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - 120, dragRef.current.origX + dx)),
      y: Math.max(8, Math.min(window.innerHeight - 120, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isBusy) return;
    const txt = input.trim();
    setInput('');
    await onQuickSend(txt);
  };

  if (collapsed) {
    return (
      <div
        style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="fixed top-0 left-0 z-50 flex items-center gap-2 bg-[#131720]/95 backdrop-blur-md border border-[#D4A853]/50 rounded-full p-1.5 shadow-2xl cursor-grab active:cursor-grabbing"
      >
        <img
          src="/src/assets/images/liria_avatar_portrait_1797287046025.jpg"
          alt="Burbuja flotante de Liria"
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-full object-cover"
        />
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expandir ventana flotante de Liria"
          className="px-2.5 py-2 text-xs font-medium text-[#F1F3F7] hover:text-[#D4A853] whitespace-nowrap"
        >
          Liria activa
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Maximizar modo flotante"
          className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#A1A9B8] hover:text-white"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Modo Flotante Liria"
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="fixed top-0 left-0 z-50 w-[min(340px,calc(100vw-16px))] bg-[#131720]/95 backdrop-blur-xl border border-white/15 rounded-2xl shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/src/assets/images/liria_avatar_portrait_1797287046025.jpg"
            alt="Liria"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#F1F3F7] truncate">Liria Flotante</p>
            <p className="text-xs text-[#A1A9B8] font-mono tabular-nums truncate">
              Bat {telemetry.batteryPercent}% · Datos {dataInfo.remainingGbFormatted}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Minimizar ventana flotante"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#A1A9B8] hover:text-white hover:bg-white/5"
          >
            <Minimize2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modo flotante"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#A1A9B8] hover:text-white hover:bg-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="text-xs text-[#A1A9B8] space-y-1 border-b border-white/10 pb-3">
          <p className="text-[#D4A853] font-medium">Radar · {tactical.gameName}</p>
          <p className="text-[#F1F3F7] leading-relaxed">{tactical.enemyPositionsSummary}</p>
        </div>

        <div className="text-xs text-[#E2E6EF] bg-[#0B0D11]/80 rounded-xl p-3 border border-white/5 max-h-28 overflow-y-auto leading-relaxed">
          {isBusy ? `Procesando respuesta para ${creatorName}...` : lastReply}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onVoiceTrigger}
            className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg bg-[#D4A853]/15 text-[#E5BE6F] hover:bg-[#D4A853]/25 text-xs font-medium transition-colors"
          >
            <Mic className="w-3.5 h-3.5" />
            Hablar
          </button>
          <button
            type="button"
            onClick={() => onSpeak(lastReply)}
            className="flex-1 min-h-[40px] flex items-center justify-center gap-1.5 rounded-lg bg-white/5 text-[#F1F3F7] hover:bg-white/10 text-xs font-medium transition-colors"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Escuchar
          </button>
        </div>

        <form onSubmit={submit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Orden rápida o pregunta..."
            aria-label="Comando rápido flotante"
            className="flex-1 min-h-[40px] bg-[#0B0D11] border border-white/10 rounded-lg px-3 text-xs text-[#F1F3F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4A853]"
          />
          <button
            type="submit"
            disabled={isBusy}
            aria-label="Enviar orden rápida"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#D4A853] text-[#0B0D11] hover:bg-[#E5BE6F] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
};
