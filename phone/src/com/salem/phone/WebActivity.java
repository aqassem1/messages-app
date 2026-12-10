package com.salem.phone;

import android.app.Activity;
import android.content.*;
import android.graphics.drawable.ColorDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import java.io.*;

/** Shared by the main screen and the call screen: the bundled interface in a WebView with the Native bridge. */
public abstract class WebActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    WebView web;
    boolean ownDialog;

    void load(String hash) {
        getWindow().setBackgroundDrawable(new ColorDrawable(0xff060403));
        getWindow().setStatusBarColor(0xff060403);
        getWindow().setNavigationBarColor(0xff060403);
        web = new WebView(this);
        web.setBackgroundColor(0xff060403);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl()); }
        });
        web.addJavascriptInterface(new Bridge(this), "Native");
        web.loadUrl("https://" + HOST + "/index.html" + hash);
        setContentView(web);
    }

    private WebResourceResponse serve(Uri u) {
        if (!HOST.equals(u.getHost())) return null;
        String path = u.getPath() == null ? "" : u.getPath().substring(1);
        try {
            if (path.equals("photo")) {
                String c = u.getQueryParameter("u");
                if (c == null || !c.startsWith("content://com.android.contacts/")) return null;
                return new WebResourceResponse("image/jpeg", null, getContentResolver().openInputStream(Uri.parse(c)));
            }
            if (path.equals("user/wall.jpg"))
                return new WebResourceResponse("image/jpeg", null, new FileInputStream(new File(getFilesDir(), "wall.jpg")));
            String type = path.endsWith(".html") ? "text/html" : path.endsWith(".css") ? "text/css" : path.endsWith(".js") ? "application/javascript"
                    : path.endsWith(".ttf") ? "font/ttf" : path.endsWith(".png") ? "image/png" : "image/jpeg";
            return new WebResourceResponse(type, "utf-8", getAssets().open(path));
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        }
    }

    void js(String code) { if (web != null) web.post(() -> web.evaluateJavascript(code, null)); }

    void open(Intent i, int code) {
        runOnUiThread(() -> {
            ownDialog = true;
            try { startActivityForResult(i, code); }
            catch (Exception e) { ownDialog = false; js("toast('تعذر الفتح على هذا الجوال')"); }
        });
    }
}
