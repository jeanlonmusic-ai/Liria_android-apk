package com.liria.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Button;
import androidx.core.app.NotificationCompat;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

public class LiriaBackgroundService extends Service {
    private static final String CHANNEL_ID = "LiriaNeuralChannel";
    private WindowManager windowManager;
    private View floatingBubble;
    private View chatPanel;
    private boolean isPanelOpen = false;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Liria Núcleo 1000x")
            .setContentText("Asistente neuronal activa en segundo plano (Puerto 5050)")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setOngoing(true)
            .build();
        startForeground(1001, notification);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(this)) {
            setupFloatingOverlay();
        }
    }

    private void setupFloatingOverlay() {
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        int layoutFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        // Burbuja flotante
        TextView bubble = new TextView(this);
        bubble.setText("L");
        bubble.setTextColor(Color.WHITE);
        bubble.setTextSize(18f);
        bubble.setGravity(Gravity.CENTER);
        bubble.setBackgroundColor(Color.parseColor("#0284C7"));
        bubble.setPadding(28, 20, 28, 20);
        floatingBubble = bubble;

        final WindowManager.LayoutParams bubbleParams = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        );
        bubbleParams.gravity = Gravity.TOP | Gravity.START;
        bubbleParams.x = 30;
        bubbleParams.y = 250;

        // Panel rápido de chat flotante
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackgroundColor(Color.parseColor("#0F172A"));
        panel.setPadding(24, 24, 24, 24);

        final TextView tvResp = new TextView(this);
        tvResp.setText("Liria 1000x lista. Escribe una orden:");
        tvResp.setTextColor(Color.parseColor("#38BDF8"));
        tvResp.setPadding(0, 0, 0, 16);

        final EditText etInput = new EditText(this);
        etInput.setHint("Ej: abre youtube, batería, hola...");
        etInput.setTextColor(Color.WHITE);
        etInput.setHintTextColor(Color.GRAY);

        Button btnSend = new Button(this);
        btnSend.setText("Enviar a Red Neuronal");
        btnSend.setOnClickListener(v -> {
            String orden = etInput.getText().toString().trim();
            if (!orden.isEmpty()) {
                etInput.setText("");
                tvResp.setText("Procesando en Núcleo 1000x...");
                new Thread(() -> {
                    String r = consultarNucleo1000x(orden);
                    mainHandler.post(() -> tvResp.setText(r));
                }).start();
            }
        });

        panel.addView(tvResp);
        panel.addView(etInput);
        panel.addView(btnSend);
        chatPanel = panel;

        final WindowManager.LayoutParams panelParams = new WindowManager.LayoutParams(
            680,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT
        );
        panelParams.gravity = Gravity.CENTER;

        floatingBubble.setOnTouchListener(new View.OnTouchListener() {
            private int initialX, initialY;
            private float initialTouchX, initialTouchY;
            private long touchStart;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = bubbleParams.x;
                        initialY = bubbleParams.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        touchStart = System.currentTimeMillis();
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        bubbleParams.x = initialX + (int) (event.getRawX() - initialTouchX);
                        bubbleParams.y = initialY + (int) (event.getRawY() - initialTouchY);
                        windowManager.updateViewLayout(floatingBubble, bubbleParams);
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (System.currentTimeMillis() - touchStart < 200) {
                            if (!isPanelOpen) {
                                windowManager.addView(chatPanel, panelParams);
                                isPanelOpen = true;
                            } else {
                                windowManager.removeView(chatPanel);
                                isPanelOpen = false;
                            }
                        }
                        return true;
                }
                return false;
            }
        });

        windowManager.addView(floatingBubble, bubbleParams);
    }

    private String consultarNucleo1000x(String textoOrden) {
        try {
            URL url = new URL("http://127.0.0");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
            conn.setConnectTimeout(3000);
            conn.setReadTimeout(15000);
            conn.setDoOutput(true);

            JSONObject payload = new JSONObject();
            payload.put("texto", textoOrden);
            payload.put("hablar", true);

            try (OutputStream os = conn.getOutputStream()) {
                byte[] input = payload.toString().getBytes(StandardCharsets.UTF_8);
                os.write(input, 0, input.length);
            }

            if (conn.getResponseCode() == 200) {
                BufferedReader br = new BufferedReader(
                    new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8)
                );
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line.trim());
                }
                JSONObject respJson = new JSONObject(sb.toString());
                return respJson.optString("respuesta", "Orden ejecutada.");
            }
        } catch (Exception e) {
            return "Núcleo 1000x apagado (puerto 5050). Ejecuta arranque_silencioso.sh en Termux.";
        }
        return "Sin respuesta del núcleo.";
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel serviceChannel = new NotificationChannel(
                CHANNEL_ID,
                "Liria Neural Service",
                NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(serviceChannel);
            }
        }
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        if (windowManager != null) {
            if (floatingBubble != null) windowManager.removeView(floatingBubble);
            if (chatPanel != null && isPanelOpen) windowManager.removeView(chatPanel);
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
