import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Download,
  LogOut,
  Smartphone,
  User,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import { CreatorProfile, PersonalityTone } from '../types/liria';
import { downloadAndroidWrapperBundle, resolvePublicAppUrl } from '../utils/androidPackager';
import { usePWAInstall } from '../utils/usePWAInstall';

interface AndroidInstallViewProps {
  profile: CreatorProfile;
  onUpdateProfile: (patch: Partial<CreatorProfile>) => void;
  firebaseUser: FirebaseUser | null;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onOpenFloating: () => void;
}

export const AndroidInstallView: React.FC<AndroidInstallViewProps> = ({
  profile,
  onUpdateProfile,
  firebaseUser,
  onGoogleSignIn,
  onGoogleSignOut,
  onOpenFloating,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [nameInput, setNameInput] = useState(profile.creatorName);
  const [wakeInput, setWakeInput] = useState(profile.wakeTime);
  const [savedNotice, setSavedNotice] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const shareableAndroidUrl =
    typeof window !== 'undefined' ? resolvePublicAppUrl(window.location.origin) : '';
  const directInstallLaunchUrl = shareableAndroidUrl ? `${shareableAndroidUrl}/?install=1` : '/?install=1';
  const isInsideIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleCopyAndroidUrl = async () => {
    if (!shareableAndroidUrl) return;
    try {
      await navigator.clipboard.writeText(shareableAndroidUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      creatorName: nameInput.trim() || 'Creador',
      wakeTime: wakeInput || '07:00',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleDownloadApkProject = async () => {
    setZipLoading(true);
    try {
      await downloadAndroidWrapperBundle(window.location.origin);
    } finally {
      setZipLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-white/10 pb-4">
        <h1 className="text-2xl font-semibold text-[#F1F3F7]">Instalación en Android, Acceso Directo y Perfil</h1>
        <p className="text-xs text-[#A1A9B8] mt-1">
          Instala Liria directamente como aplicación en tu teléfono o descarga el compilador automático para APK
        </p>
      </div>

      {/* Android Direct Install & APK Bundle */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-[#D4A853]" />
            <h2 className="text-lg font-semibold text-[#F1F3F7]">1. Instalador Directo de Liria (Uso Inmediato)</h2>
          </div>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            Chrome instala Liria directamente en Android y escritorio como aplicación independiente con icono en tu pantalla de inicio y sin barra de navegador.
          </p>

          <div className="flex flex-wrap gap-3">
            {isInstalled ? (
              <div className="flex items-center gap-2 text-sm text-[#D4A853] font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Liria ya está instalada en este dispositivo
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Instalar Liria Ahora
              </button>
            ) : (
              <div className="text-xs text-[#A1A9B8] pt-3 border-t border-white/10 space-y-3 w-full">
                {isInsideIframe && (
                  <a
                    href={directInstallLaunchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Abrir Instalador Directo en Pestaña Nueva
                  </a>
                )}
                <p className="font-semibold text-[#F1F3F7]">
                  {isIOS
                    ? 'Cómo añadir acceso directo en iPhone / iPad:'
                    : 'Cómo instalar en 2 toques desde Chrome:'}
                </p>
                <p>
                  {isIOS
                    ? 'Toca Compartir en Safari y selecciona "Añadir a pantalla de inicio".'
                    : 'Abre este enlace fuera de la vista previa (en Chrome de tu Android o en pestaña nueva), pulsa el botón "Instalar Liria Ahora" o el menú ⋮ > "Instalar aplicación".'}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    readOnly
                    value={shareableAndroidUrl}
                    aria-label="Enlace directo para instalar en Android"
                    className="flex-1 min-h-[40px] bg-[#0B0D11] border border-white/10 rounded-lg px-3 text-xs font-mono text-[#E5BE6F]"
                  />
                  <button
                    type="button"
                    onClick={handleCopyAndroidUrl}
                    className="min-h-[40px] px-3.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-[#D4A853]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUrl ? 'Copiado' : 'Copiar enlace'}
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onOpenFloating}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7]"
            >
              Probar modo flotante ahora
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Download className="w-5 h-5 text-[#D4A853]" />
            <h2 className="text-lg font-semibold text-[#F1F3F7]">2. Compilador Automático de APK (GitHub o 1 Clic)</h2>
          </div>
          <p className="text-sm text-[#C7CDD8] leading-relaxed">
            Incluye el proyecto Android preconfigurado con tu URL, servicio de burbuja flotante sobre juegos y palabra clave &quot;Liria&quot;, más un flujo automático de <span className="font-mono text-xs text-[#E5BE6F]">GitHub Actions</span> y scripts <span className="font-mono text-xs text-[#E5BE6F]">compilar-apk.bat / .sh</span> para generar el <span className="font-mono text-xs">.apk</span> sin configurar Android Studio a mano.
          </p>

          <button
            type="button"
            onClick={handleDownloadApkProject}
            disabled={zipLoading}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-sm font-semibold hover:bg-[#E5BE6F] flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            {zipLoading ? 'Empaquetando proyecto...' : 'Descargar Paquete Automático APK (.ZIP)'}
          </button>

          <p className="text-xs text-[#8B93A4] leading-relaxed">
            Este entorno web no dispone de Android SDK para entregar un binario <span className="font-mono">.apk</span> ya firmado directamente; por eso el paquete incluye compilación automática en la nube con GitHub Actions y scripts de un clic.
          </p>
        </div>
      </section>

      {/* Creator Profile & Cloud Sync */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#D4A853]" />
            <h2 className="text-lg font-semibold text-[#F1F3F7]">Identidad del Creador y Comportamiento</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="creator-name" className="text-xs text-[#A1A9B8]">
                Tu nombre (como te llamará Liria)
              </label>
              <input
                id="creator-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wake-time" className="text-xs text-[#A1A9B8]">
                Hora habitual de despertar
              </label>
              <input
                id="wake-time"
                type="time"
                value={wakeInput}
                onChange={(e) => setWakeInput(e.target.value)}
                className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm font-mono tabular-nums text-[#F1F3F7]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tone-select" className="text-xs text-[#A1A9B8]">
              Personalidad de Liria
            </label>
            <select
              id="tone-select"
              value={profile.personalityTone}
              onChange={(e) => onUpdateProfile({ personalityTone: e.target.value as PersonalityTone })}
              className="w-full min-h-[44px] bg-[#0B0D11] border border-white/10 rounded-xl px-3.5 text-sm text-[#F1F3F7]"
            >
              <option value="cercana">Amiga fiel y confidente cercana</option>
              <option value="analitica">Estratega precisa estilo Jarvis</option>
              <option value="protectora">Cuidadora proactiva y empática</option>
            </select>
          </div>

          <label className="flex items-center gap-3 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={profile.proactiveMode}
              onChange={(e) => onUpdateProfile({ proactiveMode: e.target.checked })}
              className="w-4 h-4 accent-[#D4A853]"
            />
            <span className="text-sm text-[#C7CDD8]">
              Permitir que Liria tome la iniciativa y comente de forma autónoma
            </span>
          </label>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#D4A853] text-[#0B0D11] text-xs font-semibold hover:bg-[#E5BE6F]"
            >
              Guardar perfil
            </button>
            {savedNotice && <span className="text-xs text-[#E5BE6F]">Cambios guardados</span>}
          </div>
        </form>

        {/* Cloud Sync */}
        <div className="lg:col-span-5 bg-[#131720] border border-white/10 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Cloud className="w-5 h-5 text-[#D4A853]" />
              <h2 className="text-lg font-semibold text-[#F1F3F7]">Memoria en la Nube</h2>
            </div>
            <p className="text-sm text-[#A1A9B8] leading-relaxed">
              Puedes usar Liria de inmediato en este dispositivo o conectar tu cuenta de Google para sincronizar recuerdos, dispositivos del hogar, agenda y creaciones en la nube.
            </p>
          </div>

          {firebaseUser ? (
            <div className="space-y-3 pt-2">
              <div className="text-xs text-[#F1F3F7] bg-[#0B0D11] border border-white/10 rounded-xl p-3.5">
                Sincronizado como <span className="font-semibold text-[#D4A853]">{firebaseUser.email}</span>
              </div>
              <button
                type="button"
                onClick={onGoogleSignOut}
                className="w-full min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F1F3F7] flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Desconectar nube (seguir en modo local)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full min-h-[46px] rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold text-[#F1F3F7] flex items-center justify-center gap-2"
            >
              <Cloud className="w-4 h-4 text-[#D4A853]" />
              Conectar con Google para respaldo en nube
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
