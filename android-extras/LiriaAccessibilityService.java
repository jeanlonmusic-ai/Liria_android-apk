package com.liria.assistant.android;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.graphics.Path;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import java.util.List;

public class LiriaAccessibilityService extends AccessibilityService {

    public static LiriaAccessibilityService instance;
    public static String lastScreenText = "";
    private long lastCaptureTime = 0;

    public static LiriaAccessibilityService getInstance() {
        return instance;
    }

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        long now = System.currentTimeMillis();
        // Evitar saturar el procesador leyendo la pantalla más de 2 veces por segundo
        if (now - lastCaptureTime < 400) return;
        lastCaptureTime = now;

        AccessibilityNodeInfo rootNode = getRootInActiveWindow();
        if (rootNode == null) return;

        StringBuilder sb = new StringBuilder();
        extractTextFromNode(rootNode, sb);
        String captured = sb.toString().trim();
        if (!captured.isEmpty()) {
            lastScreenText = captured;
        }
    }

    private void extractTextFromNode(AccessibilityNodeInfo node, StringBuilder sb) {
        if (node == null) return;
        if (node.getText() != null && node.getText().length() > 0) {
            sb.append(node.getText()).append("\n");
        }
        if (node.getContentDescription() != null && node.getContentDescription().length() > 0) {
            sb.append(node.getContentDescription()).append("\n");
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            extractTextFromNode(node.getChild(i), sb);
        }
    }

    @Override
    public void onInterrupt() {
        instance = null;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        instance = null;
    }

    public boolean executeGlobalAction(int action) {
        return performGlobalAction(action);
    }

    public boolean clickNodeByText(String text) {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return false;

        List<AccessibilityNodeInfo> nodes = root.findAccessibilityNodeInfosByText(text);
        if (nodes != null) {
            for (AccessibilityNodeInfo node : nodes) {
                if (node.isClickable()) {
                    return node.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                }
                AccessibilityNodeInfo parent = node.getParent();
                while (parent != null) {
                    if (parent.isClickable()) {
                        return parent.performAction(AccessibilityNodeInfo.ACTION_CLICK);
                    }
                    parent = parent.getParent();
                }
            }
        }
        return false;
    }

    public boolean tapAtCoordinates(float x, float y) {
        Path clickPath = new Path();
        clickPath.moveTo(x, y);
        GestureDescription.Builder gestureBuilder = new GestureDescription.Builder();
        gestureBuilder.addStroke(new GestureDescription.StrokeDescription(clickPath, 0, 100));
        return dispatchGesture(gestureBuilder.build(), null, null);
    }
}
