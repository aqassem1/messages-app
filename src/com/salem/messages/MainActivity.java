package com.salem.messages;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.app.role.RoleManager;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.ContentObserver;
import android.database.Cursor;
import android.graphics.*;
import android.graphics.drawable.ColorDrawable;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.*;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.provider.Telephony;
import android.telephony.SubscriptionInfo;
import android.telephony.SubscriptionManager;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int ROLE = 1, PERMS = 2, PICK = 3;
    private WebView web;
    private volatile String pending = "";
    private String picking = "";
    private boolean ownDialog;
    private final ContentObserver observer = new ContentObserver(new Handler(Looper.getMainLooper())) {
        @Override public void onChange(boolean self) { js("window.refresh&&refresh()"); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        read(getIntent());
        getWindow().setBackgroundDrawable(new ColorDrawable(0xff08070a));
        getWindow().setStatusBarColor(0xff0d0d18);
        getWindow().setNavigationBarColor(0xff08070a);
        web = new WebView(this);
        web.setBackgroundColor(0xff08070a);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setTextZoom(100);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r.getUrl()); }
        });
        web.addJavascriptInterface(new Bridge(), "Native");
        web.loadUrl("https://" + HOST + "/index.html");
        setContentView(web);
        getContentResolver().registerContentObserver(Uri.parse("content://mms-sms/"), true, observer);
        Scheduler.armAll(this);
    }

    /** Serves the bundled interface, contact photos and the user's own pictures from one local https origin. */
    private WebResourceResponse serve(Uri u) {
        if (!HOST.equals(u.getHost())) return null;
        String path = u.getPath() == null ? "" : u.getPath().substring(1);
        try {
            if (path.equals("photo")) {
                String c = u.getQueryParameter("u");
                if (c == null || !c.startsWith("content://com.android.contacts/")) return null;
                return new WebResourceResponse("image/jpeg", null, getContentResolver().openInputStream(Uri.parse(c)));
            }
            if (path.equals("user/wall.jpg") || path.equals("user/profile.jpg"))
                return new WebResourceResponse("image/jpeg", null, new FileInputStream(new File(getFilesDir(), path.substring(5))));
            String type = path.endsWith(".html") ? "text/html" : path.endsWith(".css") ? "text/css" : path.endsWith(".js") ? "application/javascript"
                    : path.endsWith(".ttf") ? "font/ttf" : path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".png") ? "image/png" : "image/jpeg";
            return new WebResourceResponse(type, "utf-8", getAssets().open(path));
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        }
    }

    @Override protected void onDestroy() { getContentResolver().unregisterContentObserver(observer); super.onDestroy(); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); read(i); js("window.openPending&&openPending()"); }
    @Override protected void onStop() { super.onStop(); if (!ownDialog) js("window.paused&&paused()"); }
    @Override protected void onResume() {
        super.onResume();
        ownDialog = false;
        js("window.resumed&&resumed()");
    }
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

    private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    private void open(Intent i, int code) {
        runOnUiThread(() -> {
            ownDialog = true;
            try { startActivityForResult(i, code); }
            catch (Exception e) { ownDialog = false; js("toast('تعذر الفتح على هذا الجوال')"); }
        });
    }

    class Bridge {
        @JavascriptInterface public boolean isDefault() { return getPackageName().equals(Telephony.Sms.getDefaultSmsPackage(MainActivity.this)); }
        @JavascriptInterface public boolean hasPerms() { return has(Manifest.permission.READ_SMS) && has(Manifest.permission.SEND_SMS); }

        @JavascriptInterface public void setup() {
            if (isDefault()) { runOnUiThread(MainActivity.this::askPermissions); return; }
            if (Build.VERSION.SDK_INT >= 29) open(getSystemService(RoleManager.class).createRequestRoleIntent(RoleManager.ROLE_SMS), ROLE);
            else open(new Intent(Telephony.Sms.Intents.ACTION_CHANGE_DEFAULT).putExtra(Telephony.Sms.Intents.EXTRA_PACKAGE_NAME, getPackageName()), ROLE);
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

        private String query(String address) {
            JSONArray out = new JSONArray();
            String key = address == null ? null : Sms.key(address);
            try (Cursor q = getContentResolver().query(Telephony.Sms.CONTENT_URI,
                    new String[]{"_id", "address", "body", "date", "date_sent", "type", "status"}, null, null, "date ASC")) {
                while (q != null && q.moveToNext()) {
                    String a = q.getString(1);
                    if (a == null || (key != null && !Sms.key(a).equals(key))) continue;
                    int type = q.getInt(5), status = q.getInt(6);
                    long other = q.getLong(4);
                    out.put(new JSONObject().put("id", q.getLong(0)).put("a", a).put("body", q.getString(2) == null ? "" : q.getString(2))
                            .put("date", q.getLong(3)).put("sent", type == 1 ? other : 0).put("delivered", type != 1 && status == 0 ? other : 0)
                            .put("type", type).put("status", status));
                }
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface public String messages(String address) { return query(address); }
        @JavascriptInterface public String all() { return query(null); }

        @JavascriptInterface public String contacts() {
            JSONArray out = new JSONArray();
            HashSet<String> seen = new HashSet<>();
            try (Cursor q = getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                    new String[]{"display_name", "data1", "photo_thumb_uri"}, null, null, "display_name COLLATE LOCALIZED ASC")) {
                while (q != null && q.moveToNext()) {
                    if (q.getString(0) == null || q.getString(1) == null || !seen.add(Sms.key(q.getString(1)))) continue;
                    out.put(new JSONObject().put("name", q.getString(0)).put("number", q.getString(1)).put("photo", q.getString(2) == null ? "" : q.getString(2)));
                }
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface public void send(String address, String body, int sub) { Sms.send(MainActivity.this, address, body, sub); }

        @JavascriptInterface public void markRead(String address) {
            getSystemService(NotificationManager.class).cancel(Sms.key(address).hashCode());
            if (!isDefault()) return;
            try (Cursor q = getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI, new String[]{"_id", "address"}, "read=0", null, null)) {
                while (q != null && q.moveToNext()) {
                    if (q.getString(1) == null || !Sms.key(q.getString(1)).equals(Sms.key(address))) continue;
                    ContentValues v = new ContentValues();
                    v.put("read", 1);
                    getContentResolver().update(ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, q.getLong(0)), v, null, null);
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface public boolean delete(String id) {
            try { return getContentResolver().delete(ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, Long.parseLong(id)), null, null) > 0; }
            catch (Exception e) { return false; }
        }

        private boolean insert(JSONObject m) throws JSONException {
            ContentValues v = new ContentValues();
            v.put("address", m.getString("a"));
            v.put("body", m.getString("body"));
            v.put("date", m.getLong("date"));
            v.put("type", m.getInt("type"));
            v.put("read", 1);
            return getContentResolver().insert(Telephony.Sms.CONTENT_URI, v) != null;
        }

        @JavascriptInterface public boolean restore(String json) {
            try { return insert(new JSONObject(json)); } catch (Exception e) { return false; }
        }

        /** Inserts backed up messages that are not already on the phone and returns how many were added. */
        @JavascriptInterface public int restoreMany(String json) {
            int added = 0;
            try {
                HashSet<String> existing = new HashSet<>();
                JSONArray now = new JSONArray(query(null)), list = new JSONArray(json);
                for (int i = 0; i < now.length(); i++) existing.add(identity(now.getJSONObject(i)));
                for (int i = 0; i < list.length(); i++) {
                    JSONObject m = list.getJSONObject(i);
                    if (existing.add(identity(m)) && insert(m)) added++;
                }
            } catch (Exception ignored) { }
            return added;
        }

        private String identity(JSONObject m) throws JSONException {
            return Sms.key(m.getString("a")) + '|' + m.getLong("date") + '|' + m.getInt("type") + '|' + m.getString("body");
        }

        @JavascriptInterface public String get(String k, String d) { return Sms.prefs(MainActivity.this).getString(k, d); }
        @JavascriptInterface public void set(String k, String v) { Sms.prefs(MainActivity.this).edit().putString(k, v).apply(); }
        @JavascriptInterface public String pending() { String p = pending; pending = ""; return p; }
        @JavascriptInterface public void call(String n) { open(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", n, null)), 0); }
        @JavascriptInterface public void copy(String t) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("sms", t));
        }

        @JavascriptInterface public void addContact(String number) {
            Intent i = number.isEmpty() ? new Intent(Intent.ACTION_INSERT, ContactsContract.Contacts.CONTENT_URI)
                    : new Intent(Intent.ACTION_INSERT_OR_EDIT).setType(ContactsContract.Contacts.CONTENT_ITEM_TYPE)
                    .putExtra(ContactsContract.Intents.Insert.PHONE, number);
            open(i, 0);
        }

        @JavascriptInterface public void sound() {
            Sms.channels(MainActivity.this);
            open(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, "sms"), 0);
        }

        @JavascriptInterface public String sims() {
            JSONArray out = new JSONArray();
            if (!has(Manifest.permission.READ_PHONE_STATE)) return out.toString();
            try {
                List<SubscriptionInfo> list = getSystemService(SubscriptionManager.class).getActiveSubscriptionInfoList();
                if (list != null) for (SubscriptionInfo s : list)
                    out.put(new JSONObject().put("id", s.getSubscriptionId())
                            .put("name", "شريحة " + (s.getSimSlotIndex() + 1) + " · " + s.getDisplayName()).put("number", ""));
            } catch (Exception ignored) { }
            return out.toString();
        }

        @JavascriptInterface public void askSims() {
            runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.READ_PHONE_STATE}, PERMS));
        }

        @JavascriptInterface public void schedule(String address, String body, double at, int sub) {
            Scheduler.add(MainActivity.this, address, body, (long) at, sub);
        }
        @JavascriptInterface public String scheduled() { return Scheduler.list(MainActivity.this).toString(); }
        @JavascriptInterface public void unschedule(double id) { Scheduler.remove(MainActivity.this, (long) id); }

        @JavascriptInterface public void pickImage(String kind) {
            picking = "wall".equals(kind) ? "wall" : "profile";
            open(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), PICK);
        }

        @JavascriptInterface public boolean canBiometric() {
            if (Build.VERSION.SDK_INT >= 29)
                return getSystemService(BiometricManager.class).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
            return Build.VERSION.SDK_INT >= 28 && getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
        }

        @JavascriptInterface public void biometric() {
            if (Build.VERSION.SDK_INT < 28) return;
            runOnUiThread(() -> new BiometricPrompt.Builder(MainActivity.this).setTitle("فتح الرسائل")
                    .setNegativeButton("استخدم الرمز", getMainExecutor(), (d, w) -> { })
                    .build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { js("window.unlocked&&unlocked()"); }
                    }));
        }
    }

    private void askPermissions() {
        ArrayList<String> p = new ArrayList<>(Arrays.asList(Manifest.permission.READ_SMS, Manifest.permission.SEND_SMS,
                Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_CONTACTS));
        if (Build.VERSION.SDK_INT >= 33) p.add(Manifest.permission.POST_NOTIFICATIONS);
        requestPermissions(p.toArray(new String[0]), PERMS);
    }

    private void saveImage(Uri uri, String name) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            Bitmap b;
            if (Build.VERSION.SDK_INT >= 28) {
                b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), uri), (d, info, src) -> {
                    int big = Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                    d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    if (big > 1600) d.setTargetSampleSize((big + 1599) / 1600);
                });
            } else {
                o.inSampleSize = 2;
                try (InputStream in = getContentResolver().openInputStream(uri)) { b = BitmapFactory.decodeStream(in, null, o); }
            }
            try (OutputStream out = new FileOutputStream(new File(getFilesDir(), name + ".jpg"))) {
                b.compress(Bitmap.CompressFormat.JPEG, 88, out);
            }
            Sms.prefs(this).edit().putString(name + "V", String.valueOf(System.currentTimeMillis())).apply();
        } catch (Exception e) {
            js("toast('تعذر فتح الصورة')");
        }
    }

    @Override protected void onActivityResult(int r, int code, Intent d) {
        if (r == ROLE && code == RESULT_OK) askPermissions();
        if (r == PICK && code == RESULT_OK && d != null && d.getData() != null) saveImage(d.getData(), picking);
    }
}
