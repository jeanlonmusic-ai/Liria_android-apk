import React, { useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  ExternalLink,
  Home,
  PhoneCall,
  Play,
  Plus,
  Rocket,
  Sliders,
  Sparkles,
  Trash2,
  Wifi,
} from 'lucide-react';
import {
  AgendaItem,
  PhoneTelemetry,
  SmartDevice,
  StreamingService,
} from '../types/liria';
import {
  calculateOptimizationGain,
  classifyBatteryAlert,
  formatDataRemaining,
} from '../utils/liriaLogic';

interface HomeDeviceViewProps {
  creatorName: string;
  devices: SmartDevice[];
  onToggleDevice: (id: string) => void;
  onChangeDeviceLevel: (id: string, level: number) => void;
  onAddDevice: (name: string, room: string, category: SmartDevice['category']) => void;
  streaming: StreamingService[];
  onToggleStreaming: (id: string) => void;
  agenda: AgendaItem[];
  onAddAgenda: (title: string, time: string, type: AgendaItem['type']) => void;
  onToggleAgenda: (id: string) => void;
  onDeleteAgenda: (id: string) => void;
  telemetry: PhoneTelemetry;
  onUpdateTelemetry: (patch: Partial<PhoneTelemetry>) => void;
  onSpeakText: (text: string) => void;
}

export const HomeDeviceView: React.FC<HomeDeviceViewProps> = ({
  creatorName,
  devices,
  onToggleDevice,
  onChangeDeviceLevel,
  onAddDevice,
  streaming,
  onToggleStreaming,
  agenda,
  onAddAgenda,
  onToggleAgenda,
  onDeleteAgenda,
  telemetry,
  onUpdateTelemetry,
  onSpeakText,
}) => {
  const [roomFilter, setRoomFilter] = useState<string>('Todas');
  const [newDevName, setNewDevName] = useState('');
  const [newDevRoom, setNewDevRoom] = useState('Sala');
  const [newDevCat, setNewDevCat] = useState<SmartDevice['category']>('luz');
  const [agendaTitle, setAgendaTitle] = useState('');
  const [agendaTime, setAgendaTime] = useState('08:30');
  const [agendaType, setAgendaType] = useState<AgendaItem['type']>('recordatorio');
  const [optReport, setOptReport] = useState<string>('');
  const [appLaunchName, setAppLaunchName] = useState('');

  const rooms = ['Todas', ...Array.from(new Set(devices.map((d) => d.room)))];
  const visibleDevices =
    roomFilter === 'Todas' ? devices : devices.filter((d) => d.room === roomFilter);

  const batteryInfo = classifyBatteryAlert(telemetry.batteryPercent, telemetry.isCharging);
  const dataInfo = formatDataRemaining(telemetry.dataPlanTotalMb, telemetry.dataPlanUsedMb);

  const handleAddDevice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDevName.trim()) return;
    onAddDevice(newDevName.trim(), newDevRoom.trim() || 'Sala', newDevCat);
    setNewDevName('');
  };

  const handleAddAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agendaTitle.trim()) return;
    onAddAgenda(agendaTitle.trim(), agendaTime, agendaType);
    setAgendaTitle('');
  };

  const runSystemOptimization = () => {
    const gain = calculateOptimizationGain(telemetry.junkCacheMb, telemetry.backgroundApps);
    onUpdateTelemetry({
      junkCacheMb: 0,
      backgroundApps: Math.max(1, telemetry.backgroundApps - 5),
    });
    const summary = `Limpieza completada: liberé ${gain.freedMb} MB de caché y aceleré la memoria en ${gain.ramBoostPercent}%.`;
    setOptReport(summary);
    onSpeakText(summary);
  };

  const testPersonalizedWakeup = () => {
    onSpeakText(
      `Buenos días, ${creatorName}. Son las ${new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      })}. Tu batería está al ${telemetry.batteryPercent}% y tienes ${
        agenda.filter((a) => !a.completed).length
      } pendientes hoy.`
    );
  };

  const quickApps = [
    { name: 'WhatsApp', url: 'https://web.whatsapp.com' },
    { name: 'YouTube', url: 'https://www.youtube.com' },
    { name: 'Spotify', url: 'https://open.spotify.com' },
    { name: 'Maps', url: 'https://maps.google.com' },
    { name: 'Gmail', url: 'https://mail.google.com' },
  ];

  const [launchedApp, setLaunchedApp] = useState<{ name: string; url: string } | null>(null);

  const handleOpenApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appLaunchName.trim()) return;
    const query = appLaunchName.trim();
    const known = quickApps.find((a) => a.name.toLowerCase() === query.toLowerCase());
    const targetUrl = known
      ? known.url
      : `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    setLaunchedApp({ name: known ? known.name : query, url: targetUrl });
    setAppLaunchName('');
  };

  return (
    <div className="space-y-8">
      {/* Architectural Smart Home Header Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#131720]">
        <img
          src="/src/assets/images/liria_home_hub_1797287045850.jpg"
          alt="Hogar inteligente conectado con Liria"
          referrerPolicy="no-referrer"
          className="w-full h-52 sm:h-64 object-cover opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11] via-[#0B0D11]/60 to-transparent p-6 flex flex-col justify-end">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#F1F3F7]">Hogar Inteligente y Control Móvil</h1>
          <p className="text-sm text-[#C7CDD8] mt-1">
            {devices.filter((d) => d.isOn).length} dispositivos activos · Batería {telemetry.batteryPercent}% · Datos restantes {dataInfo.remainingGbFormatted}
          </p>
        </div>
      </section>

      {/* Smart Home Devices */}
      <section className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Home className="w-5 h-5 text-[#D4A853]" />
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Dispositivos de la Casa</h2>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#0B0D11] rounded-xl overflow-x-auto">
            {rooms.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => setRoomFilter(room)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  roomFilter === room
                    ? 'bg-[#D4A853] text-[#0B0D11]'
                    : 'text-[#A1A9B8] hover:text-white'
                }`}
              >
                {room}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleDevices.map((dev) => (
            <div
              key={dev.id}
              className="bg-[#0B0D11]/80 border border-white/10 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#F1F3F7] truncate">{dev.name}</p>
                  <p className="text-xs text-[#8B93A4]">
                    {dev.room} · {dev.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleDevice(dev.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    dev.isOn
                      ? 'bg-[#D4A853] text-[#0B0D11]'
                      : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                  }`}
                >
                  {dev.isOn ? 'Encendido' : 'Apagado'}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <Sliders className="w-3.5 h-3.5 text-[#8B93A4] shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={dev.level}
                  aria-label={`Nivel de ${dev.name}`}
                  onChange={(e) => onChangeDeviceLevel(dev.id, Number(e.target.value))}
                  className="flex-1 accent-[#D4A853]"
                />
                <span className="text-xs font-mono tabular-nums text-[#C7CDD8] w-10 text-right">
                  {dev.category === 'clima' ? `${dev.level}°` : `${dev.level}%`}
                </span>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddDevice} className="pt-2 flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newDevName}
            onChange={(e) => setNewDevName(e.target.value)}
            placeholder="Agregar dispositivo (ej. Cámara Jardín)"
            aria-label="Nombre del nuevo dispositivo"
            className="flex-1 min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-4 text-sm text-[#F1F3F7] placeholder:text-[#6B7280]"
          />
          <input
            type="text"
            value={newDevRoom}
            onChange={(e) => setNewDevRoom(e.target.value)}
            placeholder="Habitación"
            aria-label="Habitación del dispositivo"
            className="sm:w-40 min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-sm text-[#F1F3F7]"
          />
          <select
            value={newDevCat}
            onChange={(e) => setNewDevCat(e.target.value as SmartDevice['category'])}
            aria-label="Tipo de dispositivo"
            className="min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
          >
            <option value="luz">Iluminación</option>
            <option value="clima">Clima</option>
            <option value="seguridad">Seguridad</option>
            <option value="audio">Audio</option>
            <option value="tv">Pantalla / TV</option>
            <option value="energia">Energía</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#F1F3F7] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#D4A853]" />
            Vincular
          </button>
        </form>
      </section>

      {/* Streaming + Phone Telemetry Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Streaming Hub */}
        <div className="lg:col-span-6 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F1F3F7]">Servicios de Streaming</h2>
          <div className="divide-y divide-white/10">
            {streaming.map((st) => (
              <div key={st.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#F1F3F7]">
                    {st.name} · <span className="text-xs text-[#8B93A4]">{st.category}</span>
                  </p>
                  <p className="text-xs text-[#A1A9B8] truncate">{st.nowPlaying}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleStreaming(st.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap ${
                      st.status === 'Reproduciendo'
                        ? 'bg-[#D4A853] text-[#0B0D11]'
                        : 'bg-white/5 text-[#F1F3F7] hover:bg-white/10'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    {st.status === 'Reproduciendo' ? 'Pausar' : 'Reproducir'}
                  </button>
                  <a
                    href={st.launchUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Abrir ${st.name}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-white/5 text-[#A1A9B8] hover:text-white"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Device Health, Data & Optimizer */}
        <div className="lg:col-span-6 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-semibold text-[#F1F3F7]">Rendimiento, Batería y Datos</h2>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#0B0D11]/80 border border-white/10 rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#A1A9B8]">
                <BatteryCharging className="w-4 h-4 text-[#D4A853]" />
                <span>Batería actual</span>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#F1F3F7]">
                {telemetry.batteryPercent}%
              </p>
              <p className="text-xs text-[#8B93A4]">{batteryInfo.message}</p>
            </div>

            <div className="bg-[#0B0D11]/80 border border-white/10 rounded-xl p-4 space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#A1A9B8]">
                <Wifi className="w-4 h-4 text-[#D4A853]" />
                <span>Datos disponibles</span>
              </div>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#F1F3F7]">
                {dataInfo.remainingGbFormatted}
              </p>
              <p className="text-xs text-[#8B93A4] font-mono tabular-nums">
                Uso {dataInfo.usedPercent}% · Red {telemetry.networkType}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <p className="text-sm font-medium text-[#F1F3F7]">Limpiador y acelerador</p>
              <p className="text-xs text-[#8B93A4] font-mono tabular-nums">
                Caché acumulable: {telemetry.junkCacheMb} MB · Procesos activos: {telemetry.backgroundApps}
              </p>
            </div>
            <button
              type="button"
              onClick={runSystemOptimization}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              Limpiar basura y acelerar
            </button>
          </div>

          {optReport && <p className="text-xs text-[#E5BE6F]">{optReport}</p>}

          {/* Call / SMS Auto-management + App Launcher */}
          <div className="pt-3 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[#F1F3F7]">
                <PhoneCall className="w-4 h-4 text-[#D4A853]" />
                <span>Gestión automática de llamadas y mensajes</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateTelemetry({ autoReplyCalls: !telemetry.autoReplyCalls })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    telemetry.autoReplyCalls ? 'bg-[#D4A853] text-[#0B0D11]' : 'bg-white/5 text-[#A1A9B8]'
                  }`}
                >
                  Llamadas: {telemetry.autoReplyCalls ? 'Auto' : 'Manual'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTelemetry({ autoReplySms: !telemetry.autoReplySms })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    telemetry.autoReplySms ? 'bg-[#D4A853] text-[#0B0D11]' : 'bg-white/5 text-[#A1A9B8]'
                  }`}
                >
                  Mensajes: {telemetry.autoReplySms ? 'Auto' : 'Manual'}
                </button>
              </div>
            </div>

            <form onSubmit={handleOpenApp} className="flex items-center gap-2">
              <input
                type="text"
                value={appLaunchName}
                onChange={(e) => setAppLaunchName(e.target.value)}
                placeholder="Abrir aplicación (WhatsApp, YouTube, Maps...)"
                aria-label="Abrir aplicación"
                className="flex-1 min-h-[42px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7] placeholder:text-[#6B7280]"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Rocket className="w-3.5 h-3.5 text-[#D4A853]" />
                Abrir app
              </button>
            </form>

            {launchedApp && (
              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <span className="text-[#C7CDD8] truncate">
                  Acceso directo preparado para <span className="font-semibold text-[#F1F3F7]">{launchedApp.name}</span>
                </span>
                <a
                  href={launchedApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[34px] px-3 rounded-lg bg-[#D4A853] text-[#0B0D11] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-[#E5BE6F]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir ahora
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Personalized Alarm & Daily Agenda */}
      <section className="bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AlarmClock className="w-5 h-5 text-[#D4A853]" />
            <div>
              <h2 className="text-lg font-semibold text-[#F1F3F7]">Agenda Diaria y Despertador</h2>
              <p className="text-xs text-[#8B93A4]">Liria te despierta por tu nombre ({creatorName}) y organiza tu día</p>
            </div>
          </div>
          <button
            type="button"
            onClick={testPersonalizedWakeup}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] whitespace-nowrap"
          >
            Probar saludo despertador
          </button>
        </div>

        <form onSubmit={handleAddAgenda} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="time"
            value={agendaTime}
            onChange={(e) => setAgendaTime(e.target.value)}
            aria-label="Hora de la tarea"
            className="min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-sm font-mono tabular-nums text-[#F1F3F7]"
          />
          <select
            value={agendaType}
            onChange={(e) => setAgendaType(e.target.value as AgendaItem['type'])}
            aria-label="Tipo de evento"
            className="min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3 text-xs text-[#F1F3F7]"
          >
            <option value="despertador">Despertador</option>
            <option value="reunion">Reunión</option>
            <option value="juego">Sesión de Juego</option>
            <option value="recordatorio">Recordatorio</option>
          </select>
          <input
            type="text"
            value={agendaTitle}
            onChange={(e) => setAgendaTitle(e.target.value)}
            placeholder="Agregar alarma o evento..."
            aria-label="Descripción del evento"
            className="flex-1 min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-4 text-sm text-[#F1F3F7] placeholder:text-[#6B7280]"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F] flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Agendar
          </button>
        </form>

        <div className="divide-y divide-white/10">
          {agenda.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-4">
              <label className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => onToggleAgenda(item.id)}
                  className="w-4 h-4 accent-[#D4A853]"
                />
                <span className="font-mono tabular-nums text-xs text-[#D4A853] shrink-0">{item.time}</span>
                <span className={`text-sm truncate ${item.completed ? 'line-through text-[#6B7280]' : 'text-[#F1F3F7]'}`}>
                  {item.title}
                </span>
                <span className="text-xs text-[#8B93A4] shrink-0 hidden sm:inline">· {item.type}</span>
              </label>
              <button
                type="button"
                onClick={() => onDeleteAgenda(item.id)}
                aria-label={`Eliminar evento ${item.title}`}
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
