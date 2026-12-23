import JSZip from 'jszip';
import { sanitizeSlug } from './liriaLogic';

export function resolvePublicAppUrl(currentOrigin: string): string {
  return currentOrigin;
}

export async function downloadAndroidWrapperBundle(currentOrigin: string): Promise<void> {
  const appUrl = resolvePublicAppUrl(currentOrigin);
  const zip = new JSZip();

  zip.file(
    'README-COMPILAR-APK.md',
    `# Liria — Generador Automático de APK para Android

URL configurada de tu asistente: ${appUrl}

Tienes **dos formas rápidas** de generar tu archivo \`.apk\` sin configurar Android Studio manualmente:

## Opción 1: Compilación automática en la nube (sin instalar nada en tu PC)
1. Sube esta carpeta a un repositorio privado o público en **GitHub**.
2. Ve a la pestaña **Actions** en GitHub y ejecuta **Compilar Liria APK** (o se ejecutará automáticamente al subir los archivos).
3. Al finalizar (aprox. 2 minutos), descarga el artefacto **Liria-Android-APK** que contiene \`app-debug.apk\` listo para instalar en tu teléfono.

## Opción 2: Un solo clic en tu computadora (si ya tienes Android SDK / Java)
- En Windows: haz doble clic en **compilar-apk.bat**
- En Mac/Linux: ejecuta \`bash compilar-apk.sh\`
El script instala Capacitor, copia los permisos de overlay y palabra clave "Liria", y genera \`android/app/build/outputs/apk/debug/app-debug.apk\` automáticamente.
`
  );

  zip.file(
    '.github/workflows/build-apk.yml',
    `name: Compilar Liria APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-android-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Descargar código
        uses: actions/checkout@v4

      - name: Configurar Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Configurar Java 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Instalar dependencias y crear proyecto Android
        run: |
          npm install
          npx cap add android
          mkdir -p android/app/src/main/java/com/liria/assistant/android
          cp android-extras/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
          cp android-extras/LiriaOverlayService.kt android/app/src/main/java/com/liria/assistant/android/LiriaOverlayService.kt
          npx cap sync android

      - name: Compilar APK de Android
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Publicar APK descargable
        uses: actions/upload-artifact@v4
        with:
          name: Liria-Android-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
`
  );

  zip.file(
    'compilar-apk.sh',
    `#!/usr/bin/env bash
set -e
echo "Instalando dependencias de Liria Android..."
npm install
if [ ! -d "android" ]; then
  npx cap add android
fi
mkdir -p android/app/src/main/java/com/liria/assistant/android
cp android-extras/AndroidManifest.xml android/app/src/main/AndroidManifest.xml
cp android-extras/LiriaOverlayService.kt android/app/src/main/java/com/liria/assistant/android/LiriaOverlayService.kt
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleDebug
echo "Listo! Tu APK está en: android/app/build/outputs/apk/debug/app-debug.apk"
`
  );

  zip.file(
    'compilar-apk.bat',
    `@echo off
echo Instalando dependencias de Liria Android...
call npm install
if not exist android (
  call npx cap add android
)
if not exist android\\app\\src\\main\\java\\com\\liria\\assistant\\android (
  mkdir android\\app\\src\\main\\java\\com\\liria\\assistant\\android
)
copy /Y android-extras\\AndroidManifest.xml android\\app\\src\\main\\AndroidManifest.xml
copy /Y android-extras\\LiriaOverlayService.kt android\\app\\src\\main\\java\\com\\liria\\assistant\\android\\LiriaOverlayService.kt
call npx cap sync android
cd android
call gradlew.bat assembleDebug
echo Listo! Tu APK esta en android\\app\\build\\outputs\\apk\\debug\\app-debug.apk
pause
`
  );

  zip.file(
    'package.json',
    JSON.stringify(
      {
        name: 'liria-android-apk',
        version: '1.0.0',
        private: true,
        dependencies: {
          '@capacitor/core': '^6.1.2',
          '@capacitor/android': '^6.1.2',
        },
        devDependencies: {
          '@capacitor/cli': '^6.1.2',
        },
      },
      null,
      2
    )
  );

  zip.file(
    'capacitor.config.json',
    JSON.stringify(
      {
        appId: 'com.liria.assistant.android',
        appName: 'Liria',
        webDir: 'www',
        server: {
          url: appUrl,
          cleartext: false,
          androidScheme: 'https',
        },
        android: {
          allowMixedContent: false,
          backgroundColor: '#0B0D11',
        },
      },
      null,
      2
    )
  );

  zip.file(
    'www/index.html',
    `<!doctype html>
<html lang="es">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Liria</title></head>
  <body style="background:#0B0D11;color:#F1F3F7;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0">
    <p>Conectando con el núcleo de Liria...</p>
    <script>window.location.replace(${JSON.stringify(appUrl)});</script>
  </body>
</html>`
  );

  zip.file(
    'android-extras/AndroidManifest.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <uses-permission android:name="android.permission.INTERNET" />
  <uses-permission android:name="android.permission.RECORD_AUDIO" />
  <uses-permission android:name="android.permission.CAMERA" />
  <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
  <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  <uses-permission android:name="android.permission.READ_PHONE_STATE" />
  <uses-permission android:name="android.permission.ANSWER_PHONE_CALLS" />
  <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />

  <application
    android:allowBackup="true"
    android:icon="@mipmap/ic_launcher"
    android:label="@string/app_name"
    android:roundIcon="@mipmap/ic_launcher_round"
    android:supportsRtl="true"
    android:theme="@style/AppTheme">
    <activity
      android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode"
      android:name=".MainActivity"
      android:label="@string/title_activity_main"
      android:theme="@style/AppTheme.NoActionBarLaunch"
      android:launchMode="singleTask"
      android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
      </intent-filter>
    </activity>
    <service
      android:name=".LiriaOverlayService"
      android:enabled="true"
      android:exported="false"
      android:foregroundServiceType="microphone" />
  </application>
</manifest>
`
  );

  zip.file(
    'android-extras/LiriaOverlayService.kt',
    `package com.liria.assistant.android

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.Gravity
import android.view.WindowManager
import android.webkit.WebView
import android.webkit.WebViewClient

class LiriaOverlayService : Service() {
  private var windowManager: WindowManager? = null
  private var overlayView: WebView? = null

  override fun onCreate() {
    super.onCreate()
    startForegroundNotification()
    windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else
        WindowManager.LayoutParams.TYPE_PHONE,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.END
      x = 24
      y = 140
    }

    overlayView = WebView(this).apply {
      settings.javaScriptEnabled = true
      webViewClient = WebViewClient()
      loadUrl("${appUrl}/?tab=tactical&floating=1")
    }

    windowManager?.addView(overlayView, params)
  }

  private fun startForegroundNotification() {
    val channelId = "liria_background"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(channelId, "Liria Activa", NotificationManager.IMPORTANCE_LOW)
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
    val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, channelId)
        .setContentTitle("Liria en segundo plano")
        .setContentText("Di 'Liria' o toca el acceso flotante para hablar")
        .build()
    } else {
      Notification()
    }
    startForeground(101, notification)
  }

  override fun onDestroy() {
    overlayView?.let { windowManager?.removeView(it) }
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null
}
`
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, 'liria-android-apk-proyecto.zip');
}

export async function exportGameProjectZip(options: {
  title: string;
  tier: string;
  htmlCode: string;
  readme: string;
  platformTarget: 'web' | 'android' | 'desktop';
}): Promise<void> {
  const slug = sanitizeSlug(options.title);
  const zip = new JSZip();
  zip.file('index.html', options.htmlCode);
  zip.file('README.md', `# ${options.title} (${options.tier.toUpperCase()})\n\n${options.readme}\n`);

  if (options.platformTarget === 'android') {
    zip.file(
      'capacitor.config.json',
      JSON.stringify(
        {
          appId: `com.liria.game.${slug.replace(/-/g, '')}`,
          appName: options.title,
          webDir: '.',
        },
        null,
        2
      )
    );
  } else if (options.platformTarget === 'desktop') {
    zip.file(
      'main.js',
      `const { app, BrowserWindow } = require('electron');
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1280, height: 720, backgroundColor: '#0B0D11' });
  win.loadFile('index.html');
});`
    );
    zip.file(
      'package.json',
      JSON.stringify({ name: slug, version: '1.0.0', main: 'main.js', scripts: { start: 'electron .' } }, null, 2)
    );
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${slug}-${options.platformTarget}.zip`);
}

export async function exportMangaChapterZip(options: {
  title: string;
  style: string;
  htmlReader: string;
}): Promise<void> {
  const slug = sanitizeSlug(options.title);
  const zip = new JSZip();
  zip.file(`${slug}-lector.html`, options.htmlReader);
  zip.file('metadata.txt', `Título: ${options.title}\nEstilo: ${options.style}\nCreado con Liria Estudio Manga\n`);
  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${slug}-manga-edicion.zip`);
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
