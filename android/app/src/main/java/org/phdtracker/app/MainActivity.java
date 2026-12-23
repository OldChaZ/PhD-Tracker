package org.phdtracker.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String HOME = ORIGIN + "/index.html";
    private static final int OPEN = 1, SAVE = 2, NOTIFY = 3;
    private WebView web;
    private WebMessagePort bridge;
    private ValueCallback<Uri[]> chooser;
    private String pendingExport;
    private String pendingArea;
    private boolean permissionPending;
    static boolean visible;

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(255, 254, 251));
        web = new WebView(this);
        frame.addView(web);
        setContentView(frame);
        fitScreen(frame);

        WebSettings settings = web.getSettings();
        settings.setUserAgentString(settings.getUserAgentString() + " PhDTracker/Android");
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new LocalContent());
        web.setWebChromeClient(new DocumentChooser());
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        pendingArea = getIntent().getStringExtra("area");
        web.loadUrl(HOME);
    }

    @SuppressWarnings("deprecation")
    private void fitScreen(FrameLayout frame) {
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(Color.WHITE);
            getWindow().setNavigationBarColor(Color.WHITE);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            frame.post(() -> {
                WindowInsetsController controller = frame.getWindowInsetsController();
                if (controller != null) controller.setSystemBarsAppearance(light, light);
            });
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                    | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }

    private static boolean isHome(String url) {
        return HOME.equals(url) || (url != null && url.startsWith(HOME + "#"));
    }

    // A virtual origin gives WebView stable local storage across upgrades. There is
    // no INTERNET permission, and unknown URLs never fall back to a network load.
    private final class LocalContent extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !request.isForMainFrame() || !isHome(request.getUrl().toString());
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getEncodedPath();
            if ("https".equals(url.getScheme()) && "appassets.androidplatform.net".equals(url.getEncodedAuthority())
                    && "GET".equals(request.getMethod()) && path != null && path.startsWith("/")
                    && (!request.isForMainFrame() || isHome(url.toString()))) {
                String name = path.substring(1);
                String mime = mimeType(name);
                if (mime != null) {
                    String policy = "default-src 'none'; script-src 'self'; style-src 'self'; "
                            + "img-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'";
                    try {
                        return new WebResourceResponse(mime, mime.startsWith("image/") ? null : "UTF-8",
                                200, "OK", Collections.singletonMap("Content-Security-Policy", policy),
                                getAssets().open(name));
                    } catch (IOException missing) { /* Return a local 404 below. */ }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        private String mimeType(String name) {
            switch (name) {
                case "index.html": return "text/html";
                case "styles.css": return "text/css";
                case "app.js": case "mobile.js": case "progress.js": case "workout.js":
                case "alerts.js": case "calendar.js": case "reminders.js": return "text/javascript";
                case "icon-192.png": case "icon-512.png": return "image/png";
                case "icon.svg": return "image/svg+xml";
                case "valley.webp": case "activities.webp": return "image/webp";
                case "manifest.webmanifest": return "application/manifest+json";
                default: return null;
            }
        }

        @Override public void onPageStarted(WebView view, String url, Bitmap icon) {
            disconnect();
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (bridge != null || !isHome(url) || !isHome(view.getUrl())) return;
            // Pass the port exclusively to the app's top-level document.
            view.evaluateJavascript(
                    "window.addEventListener('message', function attach(e) {"
                    + "if (e.data !== 'phd-init' || e.ports.length !== 1) return;"
                    + "window.removeEventListener('message', attach);"
                    + "window.PhDAndroid = e.ports[0];"
                    + "window.dispatchEvent(new Event('phd-android-ready'));"
                    + "});", ignored -> {
                if (isDestroyed() || bridge != null || !isHome(view.getUrl())) return;
                WebMessagePort[] ports = view.createWebMessageChannel();
                bridge = ports[0];
                bridge.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
                    @Override public void onMessage(WebMessagePort port, WebMessage message) {
                        if (bridge == ports[0] && isHome(view.getUrl())) receive(message.getData());
                    }
                });
                view.postWebMessage(new WebMessage("phd-init", new WebMessagePort[]{ports[1]}),
                        Uri.parse(ORIGIN));
                openNotification();
            });
        }
    }

    private void receive(String data) {
        if (data == null) return;
        try {
            JSONObject request = new JSONObject(data);
            switch (request.getString("action")) {
                case "permission": permissionChanged(); break;
                case "request": requestAlerts(); break;
                case "test": ReminderReceiver.show(this, "test", true); break;
                case "schedule": ReminderReceiver.replace(this, request); break;
                case "export": export(request.getString("format"), request.getString("content")); break;
            }
        } catch (JSONException | IllegalArgumentException | SecurityException error) {
            toast("PhD Tracker couldn’t complete the request.");
        }
    }

    private void permissionChanged() {
        if (bridge == null || permissionPending) return;
        boolean enabled = getSystemService(NotificationManager.class).areNotificationsEnabled();
        String state = enabled ? "granted" : "denied";
        if (!enabled && Build.VERSION.SDK_INT >= 33
                && (!getPreferences(MODE_PRIVATE).getBoolean("asked", false)
                || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
            state = "default";
        }
        web.evaluateJavascript("window.PhDMobile.permissionChanged('" + state + "')", null);
    }

    private void requestAlerts() {
        if (Build.VERSION.SDK_INT >= 33 && !permissionPending
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            permissionPending = true;
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY);
        } else permissionChanged();
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        super.onRequestPermissionsResult(code, names, results);
        if (code == NOTIFY) {
            permissionPending = false;
            if (results.length > 0) getPreferences(MODE_PRIVATE).edit().putBoolean("asked", true).apply();
            permissionChanged();
        }
    }

    private final class DocumentChooser extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                  FileChooserParams params) {
            if (!isHome(view.getUrl()) || params.getMode() != FileChooserParams.MODE_OPEN
                    || chooser != null || pendingExport != null) return false;
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,
                            new String[]{"application/json", "text/plain", "application/octet-stream"});
            chooser = callback;
            try {
                startActivityForResult(intent, OPEN);
            } catch (ActivityNotFoundException e) {
                chooser = null;
                callback.onReceiveValue(null);
                toast("No document picker is available.");
            }
            return true;
        }
    }

    private void export(String format, String content) {
        if (chooser != null || pendingExport != null) return;
        boolean json = "json".equals(format);
        if (!json && !"ics".equals(format)) return;
        String name = json ? "phd-tracker-" + LocalDate.now() + ".json" : "phd-tracker-reminders.ics";
        Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType(json ? "application/json" : "text/calendar").putExtra(Intent.EXTRA_TITLE, name);
        pendingExport = content;
        try {
            startActivityForResult(save, SAVE);
        } catch (ActivityNotFoundException e) {
            pendingExport = null;
            toast("No document picker is available.");
        }
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        boolean document = uri != null && "content".equals(uri.getScheme()) && uri.getAuthority() != null;
        if (request == OPEN && chooser != null) {
            chooser.onReceiveValue(document ? new Uri[]{uri} : null);
            chooser = null;
        } else if (request == SAVE) {
            String content = pendingExport;
            pendingExport = null;
            if (!document) return;
            if (content == null) {
                toast("The export was interrupted. Please try again.");
                return;
            }
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(content.getBytes(StandardCharsets.UTF_8));
                } catch (IOException | SecurityException e) {
                    runOnUiThread(() -> toast("Couldn’t save the file. Try another location."));
                    return;
                }
                runOnUiThread(() -> toast("File saved"));
            }, "TrackerExport").start();
        }
    }

    private void toast(String text) {
        Toast.makeText(getApplicationContext(), text, Toast.LENGTH_SHORT).show();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        pendingArea = intent.getStringExtra("area");
        openNotification();
    }

    private void openNotification() {
        if (pendingArea == null || bridge == null) return;
        if (pendingArea.matches("reading|writing|exercise|overview")) {
            web.evaluateJavascript("window.PhDMobile.open('" + pendingArea + "')", null);
        }
        pendingArea = null;
    }

    @Override protected void onResume() {
        super.onResume();
        visible = true;
        web.onResume();
        permissionChanged();
    }

    @Override protected void onPause() {
        visible = false;
        web.onPause();
        super.onPause();
    }

    @Override public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        web.evaluateJavascript("!!(window.PhDMobile && window.PhDMobile.back())", result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }

    private void disconnect() {
        if (bridge != null) bridge.close();
        bridge = null;
    }

    @Override protected void onDestroy() {
        if (chooser != null) chooser.onReceiveValue(null);
        disconnect();
        if (web.getParent() instanceof FrameLayout) ((FrameLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
