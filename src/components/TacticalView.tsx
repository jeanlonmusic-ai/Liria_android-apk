import React, { useState } from 'react';
import { Crosshair, ExternalLink, Layers, Loader2, Sparkles, Volume2 } from 'lucide-react';
import { TacticalReport } from '../types/liria';
import { clampTacticalMarkers } from '../utils/liriaLogic';

interface TacticalViewProps {
  tactical: TacticalReport;
  onUpdateTactical: (report: TacticalReport) => void;
  onOpenFloating: () => void;
  onSpeakText: (text: string) => void;
}

export const TacticalView: React.FC<TacticalViewProps> = ({
  tactical,
  onUpdateTactical,
  onOpenFloating,
  onSpeakText,
}) => {
  const [gameName, setGameName] = useState(tactical.gameName);
  const [mapName, setMapName] = useState(tactical.mapName);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const safeMarkers = clampTacticalMarkers(tactical.markers);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameName.trim()) {
      setError('Indica el nombre del videojuego que quieres que Liria domine.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/liria/tactical-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameName: gameName.trim(),
          mapName: mapName.trim(),
          question: question.trim() || 'Posiciones enemigas habituales y consejos profesionales para ganar.',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo consultar la estrategia.');

      const nextReport: TacticalReport = {
        id: `tac-${Date.now()}`,
        gameName: gameName.trim(),
        mapName: mapName.trim() || 'Mapa principal',
        adviceMarkdown: data.adviceMarkdown || '',
        enemyPositionsSummary:
          (data.markers || [])
            .filter((m: { kind: string }) => m.kind === 'enemy')
            .map((m: { label: string }) => m.label)
            .join(' · ') || 'Zonas de riesgo actualizadas en el radar.',
        markers: data.markers || tactical.markers,
        sources: data.sources || [],
        createdAt: new Date().toISOString(),
      };
      onUpdateTactical(nextReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al analizar estrategia.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header + Floating Mode Launch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F1F3F7]">Entrenador Táctico y Radar en Partida</h1>
          <p className="text-xs text-[#A1A9B8] mt-1">
            Liria investiga el meta actual en internet, marca posiciones probables y te guía por voz o ventana flotante
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFloating}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F] flex items-center gap-2 whitespace-nowrap"
        >
          <Layers className="w-4 h-4" />
          Activar Modo Flotante
        </button>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Game Learning Form + Tactical Advice */}
        <div className="lg:col-span-6 space-y-6">
          <form
            onSubmit={handleAnalyze}
            className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Aprender Videojuego y Estrategia</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="tac-game" className="text-xs text-[#A1A9B8]">
                  Videojuego
                </label>
                <input
                  id="tac-game"
                  type="text"
                  value={gameName}
                  onChange={(e) => setGameName(e.target.value)}
                  placeholder="Ej. Free Fire, Call of Duty, LoL"
                  className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="tac-map" className="text-xs text-[#A1A9B8]">
                  Mapa o modo
                </label>
                <input
                  id="tac-map"
                  type="text"
                  value={mapName}
                  onChange={(e) => setMapName(e.target.value)}
                  placeholder="Ej. Bermuda, Mirage, Grieta"
                  className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tac-q" className="text-xs text-[#A1A9B8]">
                Consulta táctica específica
              </label>
              <input
                id="tac-q"
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ej. ¿Dónde suelen esconderse los francotiradores y cómo rotar?"
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            {error && <p className="text-xs text-red-400">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Analizando meta y mapa...' : 'Estudiar juego y marcar mapa'}
            </button>
          </form>

          {/* Tactical Report Output */}
          <div className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#F1F3F7]">
                  {tactical.gameName} · {tactical.mapName}
                </h3>
                <p className="text-xs text-[#8B93A4]">Guía táctica en vivo</p>
              </div>
              <button
                type="button"
                onClick={() => onSpeakText(tactical.adviceMarkdown.slice(0, 450))}
                className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#D4A853]" />
                Escuchar consejo
              </button>
            </div>
            <p className="text-sm text-[#E2E6EF] whitespace-pre-wrap leading-relaxed">
              {tactical.adviceMarkdown}
            </p>
            {tactical.sources.length > 0 && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap gap-3">
                {tactical.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#E5BE6F] hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{src.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Tactical Radar & Map Callouts */}
        <div className="lg:col-span-6 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-[#D4A853]" />
              <h2 className="text-lg font-semibold text-[#F1F3F7]">Radar de Posiciones Probables</h2>
            </div>
            <span className="text-xs text-[#8B93A4]">
              Enemigos (rojo) · Objetivo (ámbar) · Aliado (blanco)
            </span>
          </div>

          <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/10 bg-[#0B0D11]">
            <img
              src="/src/assets/images/liria_game_arena_preview_1797287047996.jpg"
              alt="Vista táctica de arena"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-55"
            />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(255,255,255,0.12)" strokeWidth="0.4" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(255,255,255,0.12)" strokeWidth="0.4" />
              <circle cx="50" cy="50" r="28" fill="none" stroke="rgba(212,168,83,0.28)" strokeWidth="0.4" />
            </svg>

            {safeMarkers.map((marker) => {
              const color =
                marker.kind === 'enemy'
                  ? 'bg-red-500 text-white'
                  : marker.kind === 'objective'
                    ? 'bg-[#D4A853] text-[#0B0D11]'
                    : 'bg-[#F1F3F7] text-[#0B0D11]';
              return (
                <div
                  key={marker.id}
                  style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
                >
                  <span className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shadow-lg ${color}`}>
                    {marker.kind === 'enemy' ? 'E' : marker.kind === 'objective' ? 'O' : 'T'}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-[#0B0D11]/90 text-[10px] text-[#F1F3F7] whitespace-nowrap border border-white/10">
                    {marker.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="divide-y divide-white/10 text-xs">
            {safeMarkers.map((m) => (
              <div key={m.id} className="py-2 flex items-center justify-between">
                <span className="text-[#F1F3F7] font-medium">{m.label}</span>
                <span className="font-mono tabular-nums text-[#8B93A4]">
                  X:{m.x} · Y:{m.y} · {m.kind === 'enemy' ? 'Amenaza probable' : m.kind === 'objective' ? 'Objetivo' : 'Tu posición'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
