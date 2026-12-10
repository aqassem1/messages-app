package com.salem.phone;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.*;
import android.database.ContentObserver;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.*;
import android.provider.CallLog;
import android.provider.ContactsContract;
import java.io.*;
import java.util.*;

public class MainActivity extends WebActivity {
    static final int ROLE = 1, PERMS = 2, PICK = 3, EXPORT = 4, IMPORT = 5, RING = 6;
    volatile String pending = "", exporting = "", imported = "";
    Uri ringContact;
    private boolean watching;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable changed = () -> js("window.refresh&&refresh()");
    private final ContentObserver observer = new ContentObserver(main) {
        @Override public void onChange(boolean self) { main.removeCallbacks(changed); main.postDelayed(changed, 400); }
    };

    /** Android refuses to watch a provider before its permission is granted. */
    private void watch() {
        if (watching || !U.has(this, Manifest.permission.READ_CONTACTS) || !U.has(this, Manifest.permission.READ_CALL_LOG)) return;
        try {
            getContentResolver().registerContentObserver(ContactsContract.AUTHORITY_URI, true, observer);
            getContentResolver().registerContentObserver(CallLog.Calls.CONTENT_URI, true, observer);
            watching = true;
        } catch (SecurityException ignored) { }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        try {
            read(getIntent());
            if (b != null) { ringContact = b.getParcelable("ring"); exporting = readFile("export.tmp"); }
            load("");
            watch();
            Reminders.armAll(this);
        } catch (Throwable e) { // show the reason on screen instead of closing silently
            android.widget.TextView t = new android.widget.TextView(this);
            t.setTextIsSelectable(true);
            t.setPadding(40, 80, 40, 40);
            t.setText("تعذر فتح التطبيق، صوّر هذي الشاشة:\n\n" + android.util.Log.getStackTraceString(e));
            setContentView(t);
        }
    }

    private void read(Intent i) {
        Uri u = i.getData();
        if (u != null && "tel".equals(u.getScheme())) pending = "tel:" + u.getSchemeSpecificPart();
        else if (Intent.ACTION_DIAL.equals(i.getAction())) pending = "tel:";
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); read(i); js("window.openPending&&openPending()"); }
    @Override protected void onStop() { super.onStop(); if (!ownDialog) js("window.paused&&paused()"); }
    @Override protected void onResume() { super.onResume(); ownDialog = false; watch(); js("window.resumed&&resumed()"); }
    @Override protected void onDestroy() { getContentResolver().unregisterContentObserver(observer); super.onDestroy(); }
    @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { watch(); js("window.refresh&&refresh()"); }
    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.back?back():false", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    void askPermissions() {
        ArrayList<String> p = new ArrayList<>(Arrays.asList(Manifest.permission.CALL_PHONE, Manifest.permission.READ_PHONE_STATE,
                Manifest.permission.ANSWER_PHONE_CALLS, Manifest.permission.READ_CONTACTS, Manifest.permission.WRITE_CONTACTS,
                Manifest.permission.READ_CALL_LOG, Manifest.permission.WRITE_CALL_LOG));
        if (Build.VERSION.SDK_INT >= 33) p.add(Manifest.permission.POST_NOTIFICATIONS);
        requestPermissions(p.toArray(new String[0]), PERMS);
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putParcelable("ring", ringContact);
        writeFile("export.tmp", exporting);
    }

    private void writeFile(String name, String text) {
        try (OutputStream o = openFileOutput(name, MODE_PRIVATE)) { o.write(text.getBytes("UTF-8")); } catch (IOException ignored) { }
    }

    private String readFile(String name) {
        try (InputStream in = openFileInput(name)) { return text(in); } catch (IOException e) { return ""; }
    }

    private static String text(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        for (int n; (n = in.read(buf)) > 0; ) {
            o.write(buf, 0, n);
            if (o.size() > 30_000_000) throw new IOException("too big");
        }
        return o.toString("UTF-8");
    }

    @Override protected void onActivityResult(int r, int code, Intent d) {
        if (r == ROLE) { if (code == RESULT_OK) askPermissions(); js("window.refresh&&refresh()"); return; }
        if (code != RESULT_OK || d == null) return;
        try {
            if (r == PICK && d.getData() != null) {
                Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(getContentResolver(), d.getData()), (dec, info, src) -> {
                    int w = info.getSize().getWidth(), h = info.getSize().getHeight(), big = Math.max(w, h);
                    dec.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                    if (big > 1800) dec.setTargetSize(Math.max(1, w * 1800 / big), Math.max(1, h * 1800 / big));
                });
                try (OutputStream o = new FileOutputStream(new File(getFilesDir(), "wall.jpg"))) { b.compress(Bitmap.CompressFormat.JPEG, 86, o); }
                U.prefs(this).edit().putString("wall", "gallery").putString("wallV", String.valueOf(System.currentTimeMillis())).apply();
                js("window.refresh&&refresh()");
            }
            if (r == EXPORT && d.getData() != null) {
                if (exporting.isEmpty()) throw new IOException("empty");
                try (OutputStream o = getContentResolver().openOutputStream(d.getData(), "wt")) { o.write(exporting.getBytes("UTF-8")); }
                exporting = "";
                deleteFile("export.tmp");
                js("window.exported&&exported()");
            }
            if (r == IMPORT && d.getData() != null) {
                try (InputStream in = getContentResolver().openInputStream(d.getData())) { imported = text(in); }
                js("window.importReady&&importReady()");
            }
            if (r == RING && ringContact != null) {
                Uri picked = d.getParcelableExtra(RingtoneManager.EXTRA_RINGTONE_PICKED_URI);
                ContentValues v = new ContentValues();
                if (picked == null || RingtoneManager.isDefault(picked)) v.putNull(ContactsContract.Contacts.CUSTOM_RINGTONE);
                else v.put(ContactsContract.Contacts.CUSTOM_RINGTONE, picked.toString());
                getContentResolver().update(ringContact, v, null, null);
                js("toast('انحفظت النغمة')");
            }
        } catch (Exception e) {
            js("toast('ما قدرت أكمل العملية')");
        }
    }
}
