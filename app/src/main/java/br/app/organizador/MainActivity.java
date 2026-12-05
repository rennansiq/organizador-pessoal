package br.app.organizador;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.view.WindowInsets;
import android.os.Build;

public class MainActivity extends Activity {
    private WebView view;
    public class Storage {
        @JavascriptInterface public String read() {
            return getSharedPreferences("organizador", MODE_PRIVATE).getString("state", "");
        }
        @JavascriptInterface public boolean write(String json) {
            return getSharedPreferences("organizador", MODE_PRIVATE).edit().putString("state", json).commit();
        }
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        view = new WebView(this);
        setContentView(view);
        if (Build.VERSION.SDK_INT >= 35) view.setOnApplyWindowInsetsListener((v, insets) -> {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return insets;
        });
        view.getSettings().setJavaScriptEnabled(true);
        view.getSettings().setAllowContentAccess(false);
        view.getSettings().setBlockNetworkLoads(true);
        view.setWebChromeClient(new WebChromeClient());
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return true;
            }
        });
        view.addJavascriptInterface(new Storage(), "DeviceStore");
        view.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        view.evaluateJavascript("window.appBack ? appBack() : false", result -> {
            if (!"true".equals(result)) super.onBackPressed();
        });
    }
}
