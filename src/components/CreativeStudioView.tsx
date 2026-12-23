import React, { useState } from 'react';
import { BookOpen, Download, Gamepad2, Loader2, Play, Sparkles } from 'lucide-react';
import { GeneratedGame, GeneratedManga } from '../types/liria';
import { exportGameProjectZip, exportMangaChapterZip } from '../utils/androidPackager';

interface CreativeStudioViewProps {
  games: GeneratedGame[];
  onAddGame: (game: GeneratedGame) => void;
  mangas: GeneratedManga[];
  onAddManga: (manga: GeneratedManga) => void;
}

function sanitizeSvg(rawSvg: string): string {
  return rawSvg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '');
}

export const CreativeStudioView: React.FC<CreativeStudioViewProps> = ({
  games,
  onAddGame,
  mangas,
  onAddManga,
}) => {
  const [studioTab, setStudioTab] = useState<'games' | 'manga'>('games');

  // Game Studio state
  const [selectedGameId, setSelectedGameId] = useState<string>(games[0]?.id || '');
  const [gameTitle, setGameTitle] = useState('');
  const [gameGenre, setGameGenre] = useState('Acción Arcade');
  const [gameTier, setGameTier] = useState<'baja' | 'media' | 'alta'>('media');
  const [gamePrompt, setGamePrompt] = useState('');
  const [gameLoading, setGameLoading] = useState(false);
  const [gameError, setGameError] = useState('');

  // Manga Studio state
  const [selectedMangaId, setSelectedMangaId] = useState<string>(mangas[0]?.id || '');
  const [mangaTitle, setMangaTitle] = useState('');
  const [mangaStyle, setMangaStyle] = useState<GeneratedManga['style']>('Manga Seinen');
  const [mangaPremise, setMangaPremise] = useState('');
  const [mangaLoading, setMangaLoading] = useState(false);
  const [mangaError, setMangaError] = useState('');

  const activeGame = games.find((g) => g.id === selectedGameId) || games[0];
  const activeManga = mangas.find((m) => m.id === selectedMangaId) || mangas[0];

  const handleGenerateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameTitle.trim() && !gamePrompt.trim()) {
      setGameError('Escribe un título o describe el videojuego que quieres crear.');
      return;
    }
    setGameError('');
    setGameLoading(true);
    try {
      const res = await fetch('/api/liria/generate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: gameTitle.trim() || 'Juego Liria',
          genre: gameGenre,
          tier: gameTier,
          description: gamePrompt.trim() || `Juego ${gameGenre} de gama ${gameTier}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.htmlCode) {
        throw new Error(data.error || 'No se pudo compilar el prototipo.');
      }
      const created: GeneratedGame = {
        id: `game-${Date.now()}`,
        title: data.title || gameTitle.trim() || 'Juego Liria',
        genre: gameGenre,
        tier: gameTier,
        summary: data.summary || 'Juego HTML5 generado por Liria.',
        controls: data.controls || 'Teclado y botones táctiles en pantalla',
        htmlCode: data.htmlCode,
        createdAt: new Date().toISOString(),
      };
      onAddGame(created);
      setSelectedGameId(created.id);
      setGameTitle('');
      setGamePrompt('');
    } catch (err) {
      setGameError(err instanceof Error ? err.message : 'Error al generar el juego.');
    } finally {
      setGameLoading(false);
    }
  };

  const handleGenerateManga = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mangaTitle.trim() && !mangaPremise.trim()) {
      setMangaError('Escribe un título o la premisa del capítulo.');
      return;
    }
    setMangaError('');
    setMangaLoading(true);
    try {
      const res = await fetch('/api/liria/generate-manga', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: mangaTitle.trim() || 'Capítulo Liria',
          style: mangaStyle,
          premise: mangaPremise.trim() || 'Aventura nocturna de acción con giros dramáticos.',
          panelsCount: 4,
        }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.panels)) {
        throw new Error(data.error || 'No se pudo ilustrar el capítulo.');
      }
      const created: GeneratedManga = {
        id: `manga-${Date.now()}`,
        title: data.title || mangaTitle.trim() || 'Capítulo Liria',
        style: mangaStyle,
        premise: mangaPremise.trim() || 'Capítulo ilustrado por Liria.',
        panels: data.panels,
        createdAt: new Date().toISOString(),
      };
      onAddManga(created);
      setSelectedMangaId(created.id);
      setMangaTitle('');
      setMangaPremise('');
    } catch (err) {
      setMangaError(err instanceof Error ? err.message : 'Error al crear el manga.');
    } finally {
      setMangaLoading(false);
    }
  };

  const handleExportManga = async () => {
    if (!activeManga) return;
    const htmlReader = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>${activeManga.title}</title>
<style>body{background:#0B0D11;color:#F1F3F7;font-family:system-ui,sans-serif;max-width:860px;margin:0 auto;padding:32px}
.panel{border:2px solid #F1F3F7;background:#131720;margin-bottom:24px;padding:16px}
.svgbox svg{width:100%;height:auto;display:block}
.caption{font-size:13px;color:#D4A853;margin:8px 0}.bubble{background:#F1F3F7;color:#0B0D11;padding:10px 14px;border-radius:12px;font-weight:600;margin-top:8px}</style></head>
<body><h1>${activeManga.title}</h1><p>${activeManga.style} · ${activeManga.premise}</p>
${activeManga.panels
  .map(
    (p) => `<div class="panel"><div class="svgbox">${sanitizeSvg(p.inkSvg)}</div><p class="caption">${p.narration}</p><div class="bubble">${p.dialogueSpeaker}: "${p.dialogue}" (${p.sfx})</div></div>`
  )
  .join('')}</body></html>`;

    await exportMangaChapterZip({
      title: activeManga.title,
      style: activeManga.style,
      htmlReader,
    });
  };

  return (
    <div className="space-y-8">
      {/* Studio Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F1F3F7]">Estudio Creativo de Liria</h1>
          <p className="text-xs text-[#A1A9B8] mt-1">
            Desarrolla videojuegos exportables multiplataforma o ilustra capítulos de manga y cómic
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#131720] border border-white/10 rounded-xl">
          <button
            type="button"
            onClick={() => setStudioTab('games')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
              studioTab === 'games' ? 'bg-[#D4A853] text-[#0B0D11]' : 'text-[#A1A9B8] hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Videojuegos
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('manga')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
              studioTab === 'manga' ? 'bg-[#D4A853] text-[#0B0D11]' : 'text-[#A1A9B8] hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Manga y Cómic
          </button>
        </div>
      </div>

      {studioTab === 'games' ? (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Game Generator Form */}
          <form
            onSubmit={handleGenerateGame}
            className="lg:col-span-5 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Generar Videojuego</h2>
            <div className="space-y-1.5">
              <label htmlFor="game-title" className="text-xs text-[#A1A9B8]">
                Título del juego
              </label>
              <input
                id="game-title"
                type="text"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                placeholder="Ej. Centinela Neón"
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="game-genre" className="text-xs text-[#A1A9B8]">
                  Género
                </label>
                <select
                  id="game-genre"
                  value={gameGenre}
                  onChange={(e) => setGameGenre(e.target.value)}
                  className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
                >
                  <option value="Acción Arcade">Acción Arcade</option>
                  <option value="Plataformas">Plataformas</option>
                  <option value="Shooter Top-Down">Shooter Top-Down</option>
                  <option value="Puzzle Táctico">Puzzle Táctico</option>
                  <option value="Carreras Retro">Carreras Retro</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="game-tier" className="text-xs text-[#A1A9B8]">
                  Gama de motor
                </label>
                <select
                  id="game-tier"
                  value={gameTier}
                  onChange={(e) => setGameTier(e.target.value as 'baja' | 'media' | 'alta')}
                  className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
                >
                  <option value="baja">Gama Baja (Ligero)</option>
                  <option value="media">Gama Media (Arcade 60fps)</option>
                  <option value="alta">Gama Alta (Partículas + Audio)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="game-desc" className="text-xs text-[#A1A9B8]">
                Mecánicas y estilo visual
              </label>
              <textarea
                id="game-desc"
                rows={4}
                value={gamePrompt}
                onChange={(e) => setGamePrompt(e.target.value)}
                placeholder="Describe enemigos, jefes, controles táctiles o ambientación..."
                className="w-full bg-[#0B0D11] border border-white/10 rounded-xl p-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            {gameError && <p className="text-xs text-red-400">{gameError}</p>}

            <button
              type="submit"
              disabled={gameLoading}
              className="w-full min-h-[46px] rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {gameLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {gameLoading ? 'Construyendo juego...' : 'Construir juego jugable'}
            </button>

            {games.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <p className="text-xs text-[#8B93A4]">Biblioteca ({games.length})</p>
                <div className="space-y-1.5">
                  {games.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGameId(g.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors flex items-center justify-between ${
                        activeGame?.id === g.id
                          ? 'bg-white/10 text-[#F1F3F7]'
                          : 'bg-[#0B0D11]/60 text-[#A1A9B8] hover:text-white'
                      }`}
                    >
                      <span className="font-medium truncate">{g.title}</span>
                      <span className="text-[#D4A853] shrink-0">Gama {g.tier}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>

          {/* Live Playable Sandbox + Export */}
          {activeGame && (
            <div className="lg:col-span-7 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-[#F1F3F7]">{activeGame.title}</h3>
                  <p className="text-xs text-[#A1A9B8]">
                    {activeGame.genre} · Gama {activeGame.tier} · {activeGame.controls}
                  </p>
                </div>
                <span className="text-xs text-[#D4A853] flex items-center gap-1">
                  <Play className="w-3.5 h-3.5" />
                  Ejecución en vivo
                </span>
              </div>

              <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/10 bg-[#0B0D11]">
                <iframe
                  title={activeGame.title}
                  data-testid="game-preview-iframe"
                  sandbox="allow-scripts"
                  srcDoc={activeGame.htmlCode}
                  className="w-full h-full border-0"
                />
              </div>

              <p className="text-xs text-[#C7CDD8]">{activeGame.summary}</p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {(['web', 'android', 'desktop'] as const).map((platform) => (
                  <button
                    key={platform}
                    type="button"
                    onClick={() =>
                      exportGameProjectZip({
                        title: activeGame.title,
                        tier: activeGame.tier,
                        htmlCode: activeGame.htmlCode,
                        readme: activeGame.summary,
                        platformTarget: platform,
                      })
                    }
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-2 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D4A853]" />
                    Exportar {platform === 'web' ? 'Web HTML5' : platform === 'android' ? 'Android Capacitor' : 'PC Electron'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Manga Generator Form */}
          <form
            onSubmit={handleGenerateManga}
            className="lg:col-span-4 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Crear Manga o Cómic</h2>

            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#0B0D11]">
              <img
                src="/src/assets/images/liria_manga_sample_1_1797287046475.jpg"
                alt="Muestra de ilustración manga profesional"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="manga-title" className="text-xs text-[#A1A9B8]">
                Título del capítulo
              </label>
              <input
                id="manga-title"
                type="text"
                value={mangaTitle}
                onChange={(e) => setMangaTitle(e.target.value)}
                placeholder="Ej. Sombras sobre Neo-Madrid"
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="manga-style" className="text-xs text-[#A1A9B8]">
                Estilo artístico
              </label>
              <select
                id="manga-style"
                value={mangaStyle}
                onChange={(e) => setMangaStyle(e.target.value as GeneratedManga['style'])}
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
              >
                <option value="Manga Seinen">Manga Seinen (Tinta y tramas)</option>
                <option value="Manga Shonen">Manga Shonen (Acción dinámica)</option>
                <option value="Cómic Occidental">Cómic Occidental (Color cinematográfico)</option>
                <option value="Webtoon Color">Webtoon Vertical a Color</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="manga-premise" className="text-xs text-[#A1A9B8]">
                Guion o escena principal
              </label>
              <textarea
                id="manga-premise"
                rows={4}
                value={mangaPremise}
                onChange={(e) => setMangaPremise(e.target.value)}
                placeholder="Describe personajes, diálogos o el giro de la escena..."
                className="w-full bg-[#0B0D11] border border-white/10 rounded-xl p-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            {mangaError && <p className="text-xs text-red-400">{mangaError}</p>}

            <button
              type="submit"
              disabled={mangaLoading}
              className="w-full min-h-[46px] rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {mangaLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {mangaLoading ? 'Dibujando viñetas...' : 'Ilustrar capítulo'}
            </button>
          </form>

          {/* Rendered Manga Pages */}
          {activeManga && (
            <div className="lg:col-span-8 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-xl font-semibold text-[#F1F3F7]">{activeManga.title}</h3>
                  <p className="text-xs text-[#A1A9B8]">
                    {activeManga.style} · {activeManga.panels.length} viñetas
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {mangas.length > 1 && (
                    <select
                      value={activeManga.id}
                      onChange={(e) => setSelectedMangaId(e.target.value)}
                      aria-label="Seleccionar capítulo de manga"
                      className="min-h-[40px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
                    >
                      {mangas.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={handleExportManga}
                    className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D4A853]" />
                    Exportar ZIP
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeManga.panels.map((panel) => (
                  <article
                    key={panel.panelNumber}
                    className="bg-[#0B0D11] border-2 border-[#F1F3F7]/80 rounded-lg p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#8B93A4]">
                      <span>Viñeta {panel.panelNumber} · {panel.shotType}</span>
                      <span className="font-bold text-[#D4A853]">{panel.sfx}</span>
                    </div>
                    <div
                      className="aspect-[10/7] w-full rounded overflow-hidden border border-white/10 bg-[#14171F]"
                      dangerouslySetInnerHTML={{ __html: sanitizeSvg(panel.inkSvg) }}
                    />
                    <p className="text-xs text-[#A1A9B8] italic">{panel.narration}</p>
                    <div className="bg-[#F1F3F7] text-[#0B0D11] rounded-xl px-3 py-2 text-xs leading-snug">
                      <span className="font-bold">{panel.dialogueSpeaker}: </span>
                      <span>{panel.dialogue}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
