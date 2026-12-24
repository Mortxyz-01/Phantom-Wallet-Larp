package app.phantom.sim;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.fragment.app.FragmentActivity;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

public class MainActivity extends FragmentActivity {

    private static final String NOTIF_CHANNEL_ID = "phantom_activity";
    private WebView webView;
    private android.view.View privacyVeil;
    private int lastSafeTopCssPx = 0;
    private volatile boolean webReady = false;
    private long lastPausedAt = 0L;
    private ValueCallback<Uri[]> fileChooserCallback;
    private PermissionRequest pendingWebPermission;
    private String pendingNotificationTitle;
    private String pendingNotificationBody;
    private long pendingNotificationDelayMs;
    private volatile NotificationSequence pendingNotificationSequence;
    private Runnable activeNotificationSequence;
    private final AtomicBoolean notificationSequenceActive = new AtomicBoolean(false);
    private int notificationSequenceGeneration;
    private int notificationSequenceSent;
    private int notificationSequenceTotal;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private static final class NotificationSequence {
        final String title;
        final String body;
        final long intervalMs;
        final int count;
        final long initialDelayMs;

        NotificationSequence(String title, String body, long intervalMs, int count, long initialDelayMs) {
            this.title = title;
            this.body = body;
            this.intervalMs = intervalMs;
            this.count = count;
            this.initialDelayMs = initialDelayMs;
        }
    }

    private final ActivityResultLauncher<Intent> filePickerLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (fileChooserCallback == null) return;
                Uri[] uris = null;
                if (result.getResultCode() == RESULT_OK && result.getData() != null) {
                    Uri dataUri = result.getData().getData();
                    if (dataUri != null) uris = new Uri[]{dataUri};
                }
                fileChooserCallback.onReceiveValue(uris);
                fileChooserCallback = null;
            });

    private final ActivityResultLauncher<String> cameraPermLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
                if (pendingWebPermission != null) {
                    if (granted) pendingWebPermission.grant(pendingWebPermission.getResources());
                    else pendingWebPermission.deny();
                    pendingWebPermission = null;
                }
            });

    private final ActivityResultLauncher<String> notifPermLauncher =
            registerForActivityResult(new ActivityResultContracts.RequestPermission(), granted -> {
                if (!granted) {
                    int deniedSequenceCount = pendingNotificationSequence == null ? 0 : pendingNotificationSequence.count;
                    pendingNotificationTitle = null;
                    pendingNotificationBody = null;
                    pendingNotificationDelayMs = 0L;
                    pendingNotificationSequence = null;
                    if (deniedSequenceCount > 0) {
                        notificationSequenceActive.set(false);
                        notifyNotificationSequenceStatus("denied", 0, deniedSequenceCount);
                    }
                    notifyNotificationPermissionResult(false);
                    return;
                }
                NotificationSequence sequence = pendingNotificationSequence;
                pendingNotificationSequence = null;
                if (sequence != null) {
                    scheduleNotificationSequence(sequence);
                }
                if (pendingNotificationTitle != null) {
                    String title = pendingNotificationTitle;
                    String body = pendingNotificationBody;
                    long delayMs = pendingNotificationDelayMs;
                    pendingNotificationTitle = null;
                    pendingNotificationBody = null;
                    pendingNotificationDelayMs = 0L;
                    mainHandler.postDelayed(() -> dispatchSystemNotification(title, body), delayMs);
                    notifyNotificationPermissionResult(true);
                }
            });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        splashScreen.setKeepOnScreenCondition(() -> !webReady);
        mainHandler.postDelayed(() -> webReady = true, 900);

        super.onCreate(savedInstanceState);
        ensureNotificationChannel();

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.BLACK);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setNavigationBarContrastEnforced(false);
        }

        WindowInsetsControllerCompat insetsController =
                WindowCompat.getInsetsController(window, window.getDecorView());
        if (insetsController != null) {
            insetsController.setAppearanceLightStatusBars(false);
            insetsController.setAppearanceLightNavigationBars(false);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.ime());
            float density = Math.max(1f, getResources().getDisplayMetrics().density);
            lastSafeTopCssPx = Math.round(bars.top / density);
            v.setPadding(bars.left, 0, bars.right, bars.bottom);
            if (webView != null) {
                webView.evaluateJavascript(
                        "document.documentElement.style.setProperty('--safe-top','" + lastSafeTopCssPx + "px');",
                        null
                );
            }
            return WindowInsetsCompat.CONSUMED;
        });

        webView = new WebView(this);
        webView.setBackgroundColor(Color.BLACK);
        webView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setTextZoom(100);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.addJavascriptInterface(new AndroidBridge(this), "PhantomNative");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (lastSafeTopCssPx > 0) {
                    view.evaluateJavascript(
                            "document.documentElement.style.setProperty('--safe-top','" + lastSafeTopCssPx + "px');",
                            null
                    );
                }
                webReady = true;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url == null) return false;
                String host = url.getHost();
                if ("appassets.androidplatform.net".equals(host)) {
                    return false;
                }
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, url);
                    startActivity(intent);
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams params) {
                if (fileChooserCallback != null) fileChooserCallback.onReceiveValue(null);
                fileChooserCallback = filePathCallback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("image/*");
                    filePickerLauncher.launch(Intent.createChooser(intent, "Select Background Image"));
                    return true;
                } catch (Exception e) {
                    fileChooserCallback = null;
                    return false;
                }
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean needsCamera = false;
                    for (String res : request.getResources()) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            needsCamera = true;
                            break;
                        }
                    }
                    if (needsCamera) {
                        if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.CAMERA)
                                == PackageManager.PERMISSION_GRANTED) {
                            request.grant(request.getResources());
                        } else {
                            pendingWebPermission = request;
                            cameraPermLauncher.launch(Manifest.permission.CAMERA);
                        }
                    } else {
                        request.deny();
                    }
                });
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        privacyVeil = new android.view.View(this);
        privacyVeil.setBackgroundColor(Color.BLACK);
        privacyVeil.setVisibility(android.view.View.GONE);
        root.addView(privacyVeil, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView == null) {
                    finish();
                    return;
                }
                webView.evaluateJavascript(
                        "(typeof window.__phantomHandleBack === 'function' ? window.__phantomHandleBack() : false)",
                        result -> {
                            if (!"true".equals(result)) {
                                if (webView.canGoBack()) {
                                    webView.goBack();
                                } else {
                                    finish();
                                }
                            }
                        }
                );
            }
        });

        webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html");
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (privacyVeil != null) privacyVeil.setVisibility(android.view.View.GONE);
    }

    @Override
    protected void onStop() {
        if (privacyVeil != null) privacyVeil.setVisibility(android.view.View.VISIBLE);
        super.onStop();
    }

    @Override
    protected void onPause() {
        super.onPause();
        lastPausedAt = System.currentTimeMillis();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (privacyVeil != null) privacyVeil.setVisibility(android.view.View.GONE);
        if (lastPausedAt > 0 && webView != null) {
            long awayMs = Math.max(0L, System.currentTimeMillis() - lastPausedAt);
            webView.evaluateJavascript(
                    "if(typeof window.__phantomAppResumed==='function'){window.__phantomAppResumed(" + awayMs + ");}",
                    null
            );
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    NOTIF_CHANNEL_ID,
                    "Wallet Activity",
                    NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Incoming deposits, swaps, and wallet alerts");
            ch.enableVibration(true);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private boolean dispatchSystemNotification(String title, String body) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
            notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS);
            return false;
        }
        Intent launch = new Intent(this, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
                this,
                (int) (System.currentTimeMillis() & 0xffff),
                launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(this, NOTIF_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_phantom)
                .setColor(Color.parseColor("#AB9FF2"))
                .setContentTitle(title)
                .setContentText(body)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pi);

        try {
            NotificationManagerCompat.from(this).notify((int) (System.currentTimeMillis() & 0x7fffffff), b.build());
            return true;
        } catch (SecurityException ignored) {
            return false;
        }
    }

    private void scheduleNotificationSequence(NotificationSequence sequence) {
        if (!notificationSequenceActive.get()) return;
        notificationSequenceSent = 0;
        notificationSequenceTotal = sequence.count;
        int generation = ++notificationSequenceGeneration;
        Runnable task = new Runnable() {
            @Override
            public void run() {
                if (generation != notificationSequenceGeneration || !notificationSequenceActive.get()) return;
                if (!dispatchSystemNotification(sequence.title, sequence.body)) {
                    activeNotificationSequence = null;
                    notificationSequenceActive.set(false);
                    notifyNotificationSequenceStatus("failed", notificationSequenceSent, notificationSequenceTotal);
                    return;
                }
                notificationSequenceSent++;
                if (notificationSequenceSent >= sequence.count) {
                    activeNotificationSequence = null;
                    notificationSequenceActive.set(false);
                    notifyNotificationSequenceStatus("completed", notificationSequenceSent, notificationSequenceTotal);
                    return;
                }
                notifyNotificationSequenceStatus("running", notificationSequenceSent, notificationSequenceTotal);
                mainHandler.postDelayed(this, sequence.intervalMs);
            }
        };
        activeNotificationSequence = task;
        notifyNotificationSequenceStatus("running", 0, sequence.count);
        mainHandler.postDelayed(task, sequence.initialDelayMs);
    }

    private void notifyNotificationSequenceStatus(String status, int sent, int total) {
        if (webView != null) {
            runOnUiThread(() -> webView.evaluateJavascript(
                    "if(typeof window.__phantomNotificationSequenceStatus==='function'){window.__phantomNotificationSequenceStatus('" +
                            status + "'," + sent + "," + total + ");}",
                    null
            ));
        }
    }

    private void triggerBiometricPrompt() {
        runOnUiThread(() -> {
            BiometricManager bm = BiometricManager.from(this);
            int can = bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
            if (can != BiometricManager.BIOMETRIC_SUCCESS) {
                notifyBioResult(false);
                return;
            }
            Executor executor = ContextCompat.getMainExecutor(this);
            BiometricPrompt prompt = new BiometricPrompt(this, executor, new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                    notifyBioResult(true);
                }

                @Override
                public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                    notifyBioResult(false);
                }

                @Override
                public void onAuthenticationFailed() {
                    // Wait for retry or cancel
                }
            });
            BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Unlock Phantom")
                    .setSubtitle("Verify your identity to access your wallet")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
            prompt.authenticate(info);
        });
    }

    private void notifyBioResult(boolean ok) {
        if (webView != null) {
            runOnUiThread(() -> webView.evaluateJavascript(
                    "if(typeof window.__phantomBiometricResult==='function'){window.__phantomBiometricResult(" + ok + ");}",
                    null
            ));
        }
    }

    private void notifyNotificationPermissionResult(boolean granted) {
        if (webView != null) {
            webView.evaluateJavascript(
                    "if(typeof window.__phantomNotificationPermissionResult==='function'){window.__phantomNotificationPermissionResult(" + granted + ");}",
                    null
            );
        }
    }

    public class AndroidBridge {
        private final Context context;

        AndroidBridge(Context context) {
            this.context = context;
        }

        private Vibrator getVibrator() {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                return vm != null ? vm.getDefaultVibrator() : null;
            }
            return (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            try {
                int dur = Math.max(8, Math.min(500, ms));
                Vibrator vib = getVibrator();
                if (vib != null && vib.hasVibrator()) {
                    vib.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void hapticTick(String type) {
            try {
                Vibrator vib = getVibrator();
                if (vib == null || !vib.hasVibrator()) return;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    int eff = VibrationEffect.EFFECT_TICK;
                    if ("click".equals(type)) eff = VibrationEffect.EFFECT_CLICK;
                    else if ("heavy".equals(type)) eff = VibrationEffect.EFFECT_HEAVY_CLICK;
                    vib.vibrate(VibrationEffect.createPredefined(eff));
                } else {
                    int ms = "heavy".equals(type) ? 32 : "click".equals(type) ? 14 : 8;
                    vib.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void copyText(String text) {
            try {
                ClipboardManager cm = (ClipboardManager) context.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) {
                    cm.setPrimaryClip(ClipData.newPlainText("Phantom", text));
                }
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public String readClipboard() {
            try {
                ClipboardManager cm = (ClipboardManager) context.getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip()) {
                    ClipData data = cm.getPrimaryClip();
                    if (data != null && data.getItemCount() > 0) {
                        CharSequence txt = data.getItemAt(0).coerceToText(context);
                        return txt != null ? txt.toString() : "";
                    }
                }
            } catch (Exception ignored) {
            }
            return "";
        }

        @JavascriptInterface
        public void shareText(String title, String text) {
            try {
                Intent sendIntent = new Intent(Intent.ACTION_SEND);
                sendIntent.putExtra(Intent.EXTRA_TITLE, title);
                sendIntent.putExtra(Intent.EXTRA_TEXT, text);
                sendIntent.setType("text/plain");
                Intent shareIntent = Intent.createChooser(sendIntent, title);
                shareIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(shareIntent);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void shareImageBase64(String base64Png, String caption) {
            try {
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                File dir = new File(context.getCacheDir(), "shared");
                if (!dir.exists()) dir.mkdirs();
                File imgFile = new File(dir, "phantom_pnl_" + System.currentTimeMillis() + ".png");
                try (FileOutputStream fos = new FileOutputStream(imgFile)) {
                    fos.write(bytes);
                }
                Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", imgFile);
                Intent share = new Intent(Intent.ACTION_SEND);
                share.setType("image/png");
                share.putExtra(Intent.EXTRA_STREAM, uri);
                if (caption != null && !caption.isEmpty()) share.putExtra(Intent.EXTRA_TEXT, caption);
                share.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                Intent chooser = Intent.createChooser(share, "Share Phantom Card");
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(chooser);
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public boolean saveImageToGallery(String base64Png, String filename) {
            try {
                byte[] bytes = Base64.decode(base64Png, Base64.DEFAULT);
                String safeName = (filename == null || filename.isEmpty()) ? ("Phantom_" + System.currentTimeMillis() + ".png") : filename;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Images.Media.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/Phantom");
                    ContentResolver resolver = context.getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return false;
                    try (OutputStream os = resolver.openOutputStream(uri)) {
                        if (os == null) return false;
                        os.write(bytes);
                    }
                    return true;
                } else {
                    File picDir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES), "Phantom");
                    if (!picDir.exists()) picDir.mkdirs();
                    File out = new File(picDir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(out)) {
                        fos.write(bytes);
                    }
                    return true;
                }
            } catch (Exception ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean showSystemNotification(String title, String body, long delayMs) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) {
                pendingNotificationTitle = String.valueOf(title);
                pendingNotificationBody = String.valueOf(body);
                pendingNotificationDelayMs = Math.max(0L, Math.min(60000L, delayMs));
                runOnUiThread(() -> notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS));
                return true;
            }
            long clamped = Math.max(0L, Math.min(60000L, delayMs));
            mainHandler.postDelayed(() -> dispatchSystemNotification(title, body), clamped);
            return true;
        }

        @JavascriptInterface
        public boolean startNotificationSequence(String title, String body, long intervalMs, int count, long initialDelayMs) {
            if (title == null || title.trim().isEmpty() || body == null || body.trim().isEmpty() ||
                    intervalMs < 1000L || intervalMs > 3600000L || count < 1 || count > 100 ||
                    initialDelayMs < 0L || initialDelayMs > 60000L ||
                    !notificationSequenceActive.compareAndSet(false, true)) {
                return false;
            }
            NotificationSequence sequence = new NotificationSequence(title, body, intervalMs, count, initialDelayMs);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) {
                pendingNotificationSequence = sequence;
                notifyNotificationSequenceStatus("permission", 0, count);
                runOnUiThread(() -> notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS));
                return true;
            }
            mainHandler.post(() -> scheduleNotificationSequence(sequence));
            return true;
        }

        @JavascriptInterface
        public void stopNotificationSequence() {
            pendingNotificationSequence = null;
            mainHandler.post(() -> {
                if (!notificationSequenceActive.get()) return;
                if (activeNotificationSequence != null) {
                    mainHandler.removeCallbacks(activeNotificationSequence);
                    activeNotificationSequence = null;
                }
                notificationSequenceGeneration++;
                int sent = notificationSequenceSent;
                int total = notificationSequenceTotal;
                notificationSequenceActive.set(false);
                notifyNotificationSequenceStatus("stopped", sent, total);
            });
        }

        @JavascriptInterface
        public void authenticateBiometric() {
            triggerBiometricPrompt();
        }
    }
}
