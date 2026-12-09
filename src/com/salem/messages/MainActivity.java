package com.salem.messages;

import android.Manifest;
import android.app.Activity;
import android.app.role.RoleManager;
import android.content.*;
import android.database.ContentObserver;
import android.database.Cursor;
import android.net.Uri;
import android.os.*;
import android.provider.ContactsContract;
import android.provider.Telephony;
import android.webkit.*;
import org.json.*;
import java.util.*;

public class MainActivity extends Activity {
    private WebView web;
    private volatile String pending = "";
    private final ContentObserver observer = new ContentObserver(new Handler(Looper.getMainLooper())) {
        @Override public void onChange(boolean self) { js("window.refresh&&refresh()"); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        read(getIntent());
        web = new WebView(this);
        web.setBackgroundColor(0xff08070a);
        web.getSettings().setJavaScriptEnabled(true);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl("file:///android_asset/index.html");
        setContentView(web);
        getContentResolver().registerContentObserver(Uri.parse("content://mms-sms/"), true, observer);
    }

    @Override protected void onDestroy() { getContentResolver().unregisterContentObserver(observer); super.onDestroy(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); read(i); js("window.openPending&&openPending()"); }
    @Override protected void onResume() { super.onResume(); js("window.refresh&&refresh()"); }
    @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { js("window.refresh&&refresh()"); }
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.back?back():false", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    private void read(Intent i) {
        Uri u = i.getData();
        if (u != null && u.getScheme() != null && (u.getScheme().startsWith("sms") || u.getScheme().startsWith("mms")))
            pending = u.getSchemeSpecificPart().split("\\?")[0];
    }

    private void js(String code) { if (web != null) web.post(() -> web.evaluateJavascript(code, null)); }

    private boolean has(String p) { return checkSelfPermission(p) == android.content.pm.PackageManager.PERMISSION_GRANTED; }

    class Bridge {
        @JavascriptInterface public boolean isDefault() { return getPackageName().equals(Telephony.Sms.getDefaultSmsPackage(MainActivity.this)); }
        @JavascriptInterface public boolean hasPerms() { return has(Manifest.permission.READ_SMS) && has(Manifest.permission.SEND_SMS); }

        @JavascriptInterface public void setup() {
            runOnUiThread(() -> {
                if (!isDefault()) {
                    if (Build.VERSION.SDK_INT >= 29) {
                        RoleManager r = getSystemService(RoleManager.class);
                        startActivityForResult(r.createRequestRoleIntent(RoleManager.ROLE_SMS), 1);
                    } else {
                        startActivityForResult(new Intent(Telephony.Sms.Intents.ACTION_CHANGE_DEFAULT)
                                .putExtra(Telephony.Sms.Intents.EXTRA_PACKAGE_NAME, getPackageName()), 1);
                    }
                } else askPermissions();
            });
        }

        @JavascriptInterface public String threads() {
            LinkedHashMap<Long, JSONObject> map = new LinkedHashMap<>();
            HashMap<String, String> names = new HashMap<>();
            try (Cursor q = getContentResolver().query(Telephony.Sms.CONTENT_URI,
                    new String[]{"thread_id", "address", "body", "date", "read", "type"}, null, null, "date DESC")) {
                while (q != null && q.moveToNext()) {
                    long t = q.getLong(0);
                    String a = q.getString(1);
                    if (a == null) continue;
                    JSONObject o = map.get(t);
                    if (o == null) {
                        if (!names.containsKey(a)) names.put(a, Sms.contactName(MainActivity.this, a));
                        o = new JSONObject().put("t", t).put("a", a).put("name", names.get(a) == null ? a : names.get(a))
                                .put("body", q.getString(2)).put("date", q.getLong(3)).put("unread", 0);
                        map.put(t, o);
                    }
                    if (q.getInt(4) == 0 && q.getInt(5) == 1) o.put("unread", o.getInt("unread") + 1);
                }
            } catch (Exception ignored) { }
            return new JSONArray(map.values()).toString();
        }

        @JavascriptInterface public String messages(String address) {
            JSONArray out = new JSONArray();
            try (Cursor q = getContentResolver().query(Telephony.Sms.CONTENT_URI,
                    new String[]{"_id", "address", "body", "date", "date_sent", "type", "status"}, null, null, "date ASC")) {
                while (q != null && q.moveToNext()) {
                    String a = q.getString(1);
                    if (a == null || !Sms.key(a).equals(Sms.key(address))) continue;
                    out.put(new JSONObject().put("id", q.getLong(0)).put("a", a).put("body", q.getString(2))
                            .put("date", q.getLong(3)).put("sent", q.getLong(4)).put("type", q.getInt(5)).put("status", q.getInt(6)));
                }
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface public String contacts() {
            JSONArray out = new JSONArray();
            HashSet<String> seen = new HashSet<>();
            try (Cursor q = getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    new String[]{"display_name", "data1"}, null, null, "display_name ASC")) {
                while (q != null && q.moveToNext()) {
                    if (q.getString(1) == null || !seen.add(Sms.key(q.getString(1)))) continue;
                    out.put(new JSONObject().put("name", q.getString(0)).put("number", q.getString(1)));
                }
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface public void send(String address, String body) { Sms.send(MainActivity.this, address, body); }

        @JavascriptInterface public void markRead(String address) {
            if (!isDefault()) return;
            try (Cursor q = getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI,
                    new String[]{"_id", "address"}, "read=0", null, null)) {
                while (q != null && q.moveToNext()) {
                    if (q.getString(1) == null || !Sms.key(q.getString(1)).equals(Sms.key(address))) continue;
                    ContentValues v = new ContentValues();
                    v.put("read", 1);
                    getContentResolver().update(ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, q.getLong(0)), v, null, null);
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface public boolean delete(String id) {
            return getContentResolver().delete(ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, Long.parseLong(id)), null, null) > 0;
        }

        @JavascriptInterface public boolean restore(String json) {
            try {
                JSONObject m = new JSONObject(json);
                ContentValues v = new ContentValues();
                v.put("address", m.getString("a"));
                v.put("body", m.getString("body"));
                v.put("date", m.getLong("date"));
                v.put("type", m.getInt("type"));
                v.put("read", 1);
                return getContentResolver().insert(Telephony.Sms.CONTENT_URI, v) != null;
            } catch (JSONException e) { return false; }
        }

        @JavascriptInterface public String get(String k, String d) { return Sms.prefs(MainActivity.this).getString(k, d); }
        @JavascriptInterface public void set(String k, String v) { Sms.prefs(MainActivity.this).edit().putString(k, v).apply(); }
        @JavascriptInterface public String pending() { String p = pending; pending = ""; return p; }
        @JavascriptInterface public void call(String n) { startActivity(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", n, null))); }
        @JavascriptInterface public void copy(String t) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("sms", t));
        }
    }

    private void askPermissions() {
        ArrayList<String> p = new ArrayList<>(Arrays.asList(Manifest.permission.READ_SMS, Manifest.permission.SEND_SMS,
                Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_CONTACTS));
        if (Build.VERSION.SDK_INT >= 33) p.add(Manifest.permission.POST_NOTIFICATIONS);
        requestPermissions(p.toArray(new String[0]), 2);
    }

    @Override protected void onActivityResult(int r, int code, Intent d) { if (r == 1 && code == RESULT_OK) askPermissions(); }
}
