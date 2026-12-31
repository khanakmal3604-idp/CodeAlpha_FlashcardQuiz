package app.recalliq;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** A single, packaged document. No HTTP, external navigation or broad storage access. */
public final class MainActivity extends Activity {
    private static final int SAVE = 11, OPEN = 12, RESTORE = 13;
    private static final int LIMIT = 4200000;
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private WebView web;
    private byte[] pending;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((v,w) -> {
                android.graphics.Insets i = w.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setBlockNetworkLoads(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Documents(), "RecallFiles");
        try (InputStream source = getAssets().open("RecallIQ.html")) {
            web.loadDataWithBaseURL(ORIGIN, read(source), "text/html", "utf-8", null);
        } catch(IOException e) {
            message("Could not open RecallIQ. Reinstall the app.");
        }
    }

    private static String read(InputStream input) throws IOException {
        if (input == null) throw new IOException();
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        byte[] bytes = new byte[8192];
        for (int n; (n = input.read(bytes)) != -1;) {
            if (buffer.size() + n > LIMIT) throw new IOException();
            buffer.write(bytes,0,n);
        }
        return buffer.toString("UTF-8");
    }

    private void message(String text) {
        runOnUiThread(() -> Toast.makeText(this,text,Toast.LENGTH_LONG).show());
    }

    private void choose(Intent intent,int code) {
        try {
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(intent, code);
        } catch (RuntimeException ex) {
            pending=null;
            message("No compatible file picker found.");
        }
    }

    public final class Documents {
        @JavascriptInterface public void save(String name,String json) {
            if (!"RecallIQ-backup.json".equals(name) && !"RecallIQ-cards.json".equals(name)
                && !"RecallIQ-recovery.json".equals(name)) return;
            if (json == null || json.length() > LIMIT) return;
            byte[] data = json.getBytes(StandardCharsets.UTF_8);
            if (data.length > LIMIT) { message("This backup is too large."); return; }
            runOnUiThread(() -> {
                pending = data;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, name);
                choose(intent,SAVE);
            });
        }

        @JavascriptInterface public void open(boolean restore) {
            runOnUiThread(() -> choose(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"),
                restore ? RESTORE : OPEN));
        }
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code,result,data);
        final byte[] bytes = pending;
        pending = null;
        if (result != RESULT_OK || data == null) return;
        Uri uri = data.getData();
        if (uri == null || !"content".equals(uri.getScheme())) { message("Choose a document."); return; }
        io.execute(() -> {
            try {
                if (code == SAVE) {
                    if (bytes == null) throw new IOException();
                    try (OutputStream dest = getContentResolver().openOutputStream(uri,"wt")) {
                        if (dest == null) throw new IOException();
                        dest.write(bytes);
                    }
                    message("Saved your JSON file.");
                } else if (code == OPEN || code == RESTORE) {
                    try (InputStream input = getContentResolver().openInputStream(uri)) {
                        String encoded = JSONObject.quote(read(input));
                        String js = "window.recallImport && window.recallImport(" + encoded + "," + (code == RESTORE) + ")";
                        runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript(js,null); });
                    }
                }
            } catch (IOException | RuntimeException ex) {
                message("File action failed. Use a valid JSON file under 4.2 MB and try again.");
            }
        });
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.recallBack && window.recallBack()",result -> {
            if (!"true".equals(result)) moveTaskToBack(true);
        });
    }

    @Override protected void onDestroy() {
        io.shutdown();
        web.removeJavascriptInterface("RecallFiles");
        web.destroy();
        super.onDestroy();
    }
}
