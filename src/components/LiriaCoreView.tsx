import React, { useRef, useState } from 'react';
import {
  Camera,
  Ear,
  ExternalLink,
  Mic,
  MicOff,
  Plus,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ChatMessage, CreatorProfile, MemoryFact } from '../types/liria';
import { computeVoiceSimilarity } from '../utils/liriaLogic';

interface LiriaCoreViewProps {
  profile: CreatorProfile;
  onUpdateProfile: (patch: Partial<CreatorProfile>) => void;
  messages: ChatMessage[];
  memories: MemoryFact[];
  onSendMessage: (text: string, imageBase64?: string) => Promise<void>;
  onAddMemory: (category: MemoryFact['category'], fact: string) => void;
  onDeleteMemory: (id: string) => void;
  onProactiveTrigger: () => Promise<void>;
  onSpeakText: (text: string) => void;
  isSending: boolean;
  isSpeaking: boolean;
  onStopSpeaking: () => void;
  isListening: boolean;
  onToggleListening: () => void;
  wakeListening: boolean;
  onToggleWakeListening: () => void;
  speechSupported: boolean;
}

export const LiriaCoreView: React.FC<LiriaCoreViewProps> = ({
  profile,
  onUpdateProfile,
  messages,
  memories,
  onSendMessage,
  onAddMemory,
  onDeleteMemory,
  onProactiveTrigger,
  onSpeakText,
  isSending,
  isSpeaking,
  onStopSpeaking,
  isListening,
  onToggleListening,
  wakeListening,
  onToggleWakeListening,
  speechSupported,
}) => {
  const [input, setInput] = useState('');
  const [newFact, setNewFact] = useState('');
  const [newFactCat, setNewFactCat] = useState<MemoryFact['category']>('preferencia');
  const [biometricOpen, setBiometricOpen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [faceStatus, setFaceStatus] = useState<string>('');
  const [voiceMatchScore, setVoiceMatchScore] = useState<number | null>(null);
  const [biometricLoading, setBiometricLoading] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    await onSendMessage(text);
  };

  const handleAddMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFact.trim()) return;
    onAddMemory(newFactCat, newFact.trim());
    setNewFact('');
  };

  const startCamera = async () => {
    try {
      setFaceStatus('Iniciando cámara...');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setFaceStatus('Cámara lista. Presiona "Verificar rostro".');
    } catch {
      setFaceStatus('No se pudo acceder a la cámara en este navegador.');
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const captureAndVerifyFace = async () => {
    if (!videoRef.current) return;
    setBiometricLoading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);

      const res = await fetch('/api/liria/verify-creator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, creatorName: profile.creatorName }),
      });
      const data = await res.json();
      if (data.faceDetected) {
        onUpdateProfile({
          faceSignature: data.signatureSummary || 'Rostro verificado',
          faceVerifiedAt: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        });
        setFaceStatus(data.greeting || `Creador ${profile.creatorName} reconocido.`);
        if (data.greeting) onSpeakText(data.greeting);
      } else {
        setFaceStatus('No distinguí un rostro claro; acércate con buena luz e inténtalo de nuevo.');
      }
    } catch {
      setFaceStatus('Error al verificar rostro con el núcleo.');
    } finally {
      setBiometricLoading(false);
    }
  };

  const captureVoiceprint = async (mode: 'enroll' | 'verify') => {
    setBiometricLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const bins = new Uint8Array(analyser.frequencyBinCount);
      await new Promise((r) => setTimeout(r, 900));
      analyser.getByteFrequencyData(bins);
      const spectrum = Array.from(bins.slice(0, 16));

      stream.getTracks().forEach((t) => t.stop());
      await ctx.close();

      if (mode === 'enroll' || profile.voiceSpectrum.length === 0) {
        onUpdateProfile({
          voiceSpectrum: spectrum,
          voiceSignature: `Huella espectral registrada (${spectrum.slice(0, 4).join('-')})`,
        });
        setVoiceMatchScore(100);
      } else {
        const similarity = computeVoiceSimilarity(profile.voiceSpectrum, spectrum);
        setVoiceMatchScore(similarity);
      }
    } catch {
      setFaceStatus('Activa permisos de micrófono para registrar o verificar tu voz.');
    } finally {
      setBiometricLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Split: Liria Presence + Live Conversation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Liria Identity & Biometric Controls */}
        <div className="lg:col-span-4 bg-[#131720] border border-white/10 rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="relative aspect-square w-full max-w-[260px] mx-auto rounded-2xl overflow-hidden border border-white/10 bg-[#0B0D11]">
              <img
                src="/src/assets/images/liria_avatar_portrait_1797287046025.jpg"
                alt="Retrato de Liria"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/70 to-transparent">
                <p className="text-lg font-semibold text-[#F1F3F7]">Liria</p>
                <p className="text-xs text-[#A1A9B8]">
                  Creador: {profile.creatorName} · {isSpeaking ? 'Hablando' : isListening ? 'Escuchando' : 'Atenta'}
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#A1A9B8]">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Voz humana</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ voiceName: 'Zephyr' })}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      profile.voiceName === 'Zephyr'
                        ? 'bg-[#D4A853] text-[#0B0D11]'
                        : 'bg-white/5 text-[#A1A9B8] hover:text-white'
                    }`}
                  >
                    Zephyr
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ voiceName: 'Kore' })}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      profile.voiceName === 'Kore'
                        ? 'bg-[#D4A853] text-[#0B0D11]'
                        : 'bg-white/5 text-[#A1A9B8] hover:text-white'
                    }`}
                  >
                    Kore
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <span>Activación por voz &quot;Liria&quot;</span>
                <button
                  type="button"
                  onClick={onToggleWakeListening}
                  disabled={!speechSupported}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    wakeListening
                      ? 'bg-[#D4A853]/20 text-[#E5BE6F] border border-[#D4A853]/40'
                      : 'bg-white/5 text-[#A1A9B8] hover:text-white'
                  } disabled:opacity-40`}
                >
                  <Ear className="w-3.5 h-3.5" />
                  {wakeListening ? 'Activa' : 'Activar'}
                </button>
              </div>

              <div className="flex items-center justify-between py-2">
                <span>Iniciativa autónoma</span>
                <button
                  type="button"
                  onClick={onProactiveTrigger}
                  disabled={isSending}
                  className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4A853]" />
                  Pensar ahora
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setBiometricOpen((v) => !v);
                if (biometricOpen) stopCamera();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-sm font-medium text-[#F1F3F7] flex items-center justify-center gap-2 transition-colors"
            >
              <UserCheck className="w-4 h-4 text-[#D4A853]" />
              {biometricOpen ? 'Ocultar biometría' : 'Reconocimiento de voz y rostro'}
            </button>
          </div>
        </div>

        {/* Right: Conversational Stream */}
        <div className="lg:col-span-8 bg-[#131720] border border-white/10 rounded-2xl p-5 flex flex-col min-h-[520px] max-h-[680px]">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <h1 className="text-2xl font-semibold text-[#F1F3F7]">Conversación continua con Liria</h1>
              <p className="text-xs text-[#A1A9B8] mt-0.5">
                Conectada a internet en tiempo real · Control del hogar, agenda, juegos y teléfono
              </p>
            </div>
            {isSpeaking && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#D4A853]/15 text-[#E5BE6F] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <VolumeX className="w-4 h-4" />
                Silenciar
              </button>
            )}
          </div>

          {/* Messages */}
          <div
            data-testid="chat-messages"
            className="flex-1 overflow-y-auto py-4 space-y-4 pr-1"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#D4A853] text-[#0B0D11] font-medium'
                      : 'bg-[#0B0D11]/90 border border-white/10 text-[#F1F3F7]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {msg.actionsTaken && msg.actionsTaken.length > 0 && (
                    <p className="mt-2 pt-2 border-t border-white/10 text-xs text-[#D4A853]">
                      Acciones ejecutadas: {msg.actionsTaken.join(' · ')}
                    </p>
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap gap-x-3 gap-y-1">
                      {msg.sources.map((src) => (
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
                <div className="flex items-center gap-3 mt-1 px-1 text-[11px] text-[#8B93A4]">
                  <span>{msg.role === 'user' ? profile.creatorName : 'Liria'} · {msg.timestamp}</span>
                  {msg.role === 'liria' && (
                    <button
                      type="button"
                      onClick={() => onSpeakText(msg.content)}
                      aria-label="Escuchar respuesta de Liria"
                      className="inline-flex items-center gap-1 hover:text-[#D4A853] transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Escuchar
                    </button>
                  )}
                </div>
              </div>
            ))}

            {isSending && (
              <div className="text-xs text-[#A1A9B8] px-2">Liria está pensando y verificando información...</div>
            )}
          </div>

          {/* Quick Suggested Intents */}
          <div className="flex items-center gap-2 overflow-x-auto py-2 border-t border-white/10">
            {[
              '¿Cuántos datos y batería me quedan?',
              'Enciende las luces de la sala al 80%',
              'Despiértame mañana a las 06:45 por mi nombre',
              'Busca noticias de videojuegos hoy',
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSendMessage(prompt)}
                disabled={isSending}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#C7CDD8] whitespace-nowrap shrink-0 transition-colors"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="pt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleListening}
              disabled={!speechSupported}
              aria-label={isListening ? 'Detener micrófono' : 'Hablar con Liria'}
              className={`min-h-[46px] min-w-[46px] rounded-xl flex items-center justify-center transition-colors ${
                isListening
                  ? 'bg-[#D4A853] text-[#0B0D11]'
                  : 'bg-white/5 text-[#F1F3F7] hover:bg-white/10'
              } disabled:opacity-40`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Escribe o habla con Liria, ${profile.creatorName}...`}
              aria-label="Mensaje para Liria"
              className="flex-1 min-h-[46px] bg-[#0B0D11] border border-white/10 rounded-xl px-4 text-sm text-[#F1F3F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4A853]"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="min-h-[46px] px-5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] disabled:opacity-50 flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              Enviar
            </button>
          </form>
        </div>
      </section>

      {/* Biometric Verification Drawer (when open) */}
      {biometricOpen && (
        <section className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#F1F3F7]">Reconocimiento Biométrico de Creador</h2>
              <p className="text-xs text-[#A1A9B8]">
                Rostro: {profile.faceSignature} · Voz: {profile.voiceSignature}
              </p>
            </div>
            {voiceMatchScore !== null && (
              <span className="text-xs font-mono tabular-nums text-[#D4A853]">
                Coincidencia vocal: {voiceMatchScore}%
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="aspect-video bg-[#0B0D11] border border-white/10 rounded-xl overflow-hidden flex items-center justify-center">
                <video ref={videoRef} muted playsInline className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`} />
                {!cameraActive && (
                  <p className="text-xs text-[#8B93A4] px-4 text-center">
                    Activa tu cámara para que Liria reconozca tu rostro como su creador.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4 text-[#D4A853]" />
                    Encender cámara
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={captureAndVerifyFace}
                      disabled={biometricLoading}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F]"
                    >
                      {biometricLoading ? 'Analizando...' : 'Verificar rostro'}
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 text-xs font-medium text-[#A1A9B8]"
                    >
                      Apagar cámara
                    </button>
                  </>
                )}
              </div>
              {faceStatus && <p className="text-xs text-[#E5BE6F]">{faceStatus}</p>}
            </div>

            <div className="space-y-3 flex flex-col justify-between bg-[#0B0D11]/60 border border-white/10 rounded-xl p-4">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-[#F1F3F7]">Huella espectral de voz</h3>
                <p className="text-xs text-[#A1A9B8] leading-relaxed">
                  Liria analiza las frecuencias fundamentales de tu micrófono para distinguir tu voz de otras personas.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => captureVoiceprint('enroll')}
                  disabled={biometricLoading}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7]"
                >
                  Registrar mi voz (1s)
                </button>
                <button
                  type="button"
                  onClick={() => captureVoiceprint('verify')}
                  disabled={biometricLoading || profile.voiceSpectrum.length === 0}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold disabled:opacity-40"
                >
                  Comprobar voz
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Learned Memory Bank */}
      <section className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Memoria Viva y Aprendizaje Continuo</h2>
            <p className="text-xs text-[#A1A9B8]">
              {memories.length} recuerdos guardados sobre tus gustos, rutinas y proyectos
            </p>
          </div>
        </div>

        <form onSubmit={handleAddMemorySubmit} className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={newFactCat}
            onChange={(e) => setNewFactCat(e.target.value as MemoryFact['category'])}
            aria-label="Categoría de recuerdo"
            className="min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
          >
            <option value="preferencia">Preferencia</option>
            <option value="rutina">Rutina</option>
            <option value="juego">Videojuego</option>
            <option value="persona">Vínculo personal</option>
            <option value="aprendizaje">Aprendizaje</option>
          </select>
          <input
            type="text"
            value={newFact}
            onChange={(e) => setNewFact(e.target.value)}
            placeholder="Enséñale algo nuevo a Liria sobre ti..."
            aria-label="Nuevo recuerdo para Liria"
            className="flex-1 min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-4 text-sm text-[#F1F3F7] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4A853]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Guardar recuerdo
          </button>
        </form>

        <div className="divide-y divide-white/10">
          {memories.map((mem) => (
            <div key={mem.id} className="py-3 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm text-[#F1F3F7]">{mem.fact}</p>
                <p className="text-xs text-[#8B93A4]">
                  {mem.category} · confianza {Math.round(mem.confidence * 100)}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteMemory(mem.id)}
                aria-label={`Olvidar recuerdo: ${mem.fact}`}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8B93A4] hover:text-red-400 hover:bg-white/5 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
