package com.salem.phone;

import android.Manifest;
import android.app.NotificationManager;
import android.app.role.RoleManager;
import android.content.*;
import android.database.Cursor;
import android.hardware.biometrics.BiometricPrompt;
import android.media.AudioManager;
import android.media.RingtoneManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.*;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.provider.MediaStore;
import android.provider.Settings;
import android.telecom.TelecomManager;
import android.webkit.JavascriptInterface;
import org.json.*;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.*;

/** Everything the interface may ask the phone to do. */
class Bridge {
    private static final String[] PRIVATE = {"pinHash", "pinSalt", "blockedLog", "reminders"};
    private final WebActivity a;
    private ToneGenerator tones;

    Bridge(WebActivity a) { this.a = a; }

    private MainActivity main() { return a instanceof MainActivity ? (MainActivity) a : null; }

    // ---- setup

    @JavascriptInterface public boolean isDefault() { return a.getSystemService(RoleManager.class).isRoleHeld(RoleManager.ROLE_DIALER); }
    @JavascriptInterface public boolean hasPerms() {
        return U.has(a, Manifest.permission.READ_CONTACTS) && U.has(a, Manifest.permission.READ_CALL_LOG) && U.has(a, Manifest.permission.CALL_PHONE);
    }
    @JavascriptInterface public void setup() {
        if (main() == null) return;
        if (isDefault()) a.runOnUiThread(main()::askPermissions);
        else a.open(a.getSystemService(RoleManager.class).createRequestRoleIntent(RoleManager.ROLE_DIALER), MainActivity.ROLE);
    }

    // ---- contacts

    @JavascriptInterface public String contacts() {
        LinkedHashMap<Long, JSONObject> map = new LinkedHashMap<>();
        if (U.has(a, Manifest.permission.READ_CONTACTS)) try (Cursor q = a.getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{"contact_id", "lookup", "display_name", "photo_thumb_uri", "starred", "data1", "data2", "data3"},
                null, null, "display_name COLLATE LOCALIZED ASC")) {
            HashSet<String> seen = new HashSet<>();
            while (q != null && q.moveToNext()) {
                String number = q.getString(5);
                if (q.getString(2) == null || number == null) continue;
                long id = q.getLong(0);
                JSONObject o = map.get(id);
                if (o == null) map.put(id, o = new JSONObject().put("id", id).put("lookup", q.getString(1)).put("name", q.getString(2))
                        .put("photo", q.getString(3) == null ? "" : q.getString(3)).put("star", q.getInt(4) == 1).put("nums", new JSONArray()));
                if (seen.add(id + ":" + U.key(number))) o.getJSONArray("nums").put(new JSONObject().put("n", number)
                        .put("label", ContactsContract.CommonDataKinds.Phone.getTypeLabel(a.getResources(), q.getInt(6), q.getString(7)).toString()));
            }
        } catch (Exception ignored) { }
        return new JSONArray(map.values()).toString();
    }

    private static Uri contactUri(double id, String lookup) { return ContactsContract.Contacts.getLookupUri((long) id, lookup); }

    @JavascriptInterface public boolean star(double id, String lookup, boolean on) {
        ContentValues v = new ContentValues();
        v.put("starred", on ? 1 : 0);
        try { return a.getContentResolver().update(contactUri(id, lookup), v, null, null) > 0; }
        catch (Exception e) { return false; }
    }

    @JavascriptInterface public void editContact(double id, String lookup) {
        a.open(new Intent(Intent.ACTION_EDIT).setDataAndType(contactUri(id, lookup), ContactsContract.Contacts.CONTENT_ITEM_TYPE)
                .putExtra("finishActivityOnSaveCompleted", true), 0);
    }

    @JavascriptInterface public boolean deleteContact(String lookup) {
        try { return a.getContentResolver().delete(Uri.withAppendedPath(ContactsContract.Contacts.CONTENT_LOOKUP_URI, lookup), null, null) > 0; }
        catch (Exception e) { return false; }
    }

    @JavascriptInterface public boolean saveContact(String json) {
        try {
            JSONObject o = new JSONObject(json);
            ArrayList<ContentProviderOperation> ops = new ArrayList<>();
            ops.add(ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
                    .withValue("account_type", null).withValue("account_name", null).build());
            ops.add(data(ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE).withValue("data1", o.getString("name")).build());
            JSONArray phones = o.getJSONArray("phones");
            for (int i = 0; i < phones.length(); i++)
                ops.add(data(ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE).withValue("data1", phones.getString(i))
                        .withValue("data2", ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE).build());
            if (!o.optString("note").isEmpty()) ops.add(data(ContactsContract.CommonDataKinds.Note.CONTENT_ITEM_TYPE).withValue("data1", o.getString("note")).build());
            android.content.ContentProviderResult[] r = a.getContentResolver().applyBatch(ContactsContract.AUTHORITY, ops);
            if (o.optBoolean("star")) {
                ContentValues v = new ContentValues();
                v.put("starred", 1);
                a.getContentResolver().update(ContactsContract.RawContacts.getContactLookupUri(a.getContentResolver(), r[0].uri), v, null, null);
            }
            return true;
        } catch (Exception e) { return false; }
    }

    private static ContentProviderOperation.Builder data(String type) {
        return ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI).withValueBackReference("raw_contact_id", 0).withValue("mimetype", type);
    }

    @JavascriptInterface public void ringtone(double id, String lookup) {
        if (main() == null) return;
        main().ringContact = contactUri(id, lookup);
        a.open(new Intent(RingtoneManager.ACTION_RINGTONE_PICKER).putExtra(RingtoneManager.EXTRA_RINGTONE_TYPE, RingtoneManager.TYPE_RINGTONE)
                .putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_DEFAULT, true).putExtra(RingtoneManager.EXTRA_RINGTONE_SHOW_SILENT, false), MainActivity.RING);
    }

    // ---- call log

    @JavascriptInterface public String log(int limit) {
        U.purgeBlocked(a);
        JSONArray out = new JSONArray();
        if (U.has(a, Manifest.permission.READ_CALL_LOG)) try (Cursor q = a.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                new String[]{"_id", "number", "type", "date", "duration", "name"}, null, null, "date DESC")) {
            while (q != null && out.length() < limit && q.moveToNext())
                out.put(new JSONObject().put("id", q.getLong(0)).put("n", q.getString(1) == null ? "" : q.getString(1)).put("type", q.getInt(2))
                        .put("date", q.getLong(3)).put("dur", q.getLong(4)).put("name", q.getString(5) == null ? "" : q.getString(5)));
        } catch (Exception ignored) { }
        return out.toString();
    }

    @JavascriptInterface public void deleteLog(String ids) {
        if (!ids.matches("[0-9]+(,[0-9]+)*")) return;
        try { a.getContentResolver().delete(CallLog.Calls.CONTENT_URI, "_id IN (" + ids + ")", null); } catch (Exception ignored) { }
    }

    @JavascriptInterface public void clearLog() {
        try { a.getContentResolver().delete(CallLog.Calls.CONTENT_URI, null, null); } catch (Exception ignored) { }
    }

    /** Adds backed up calls that are not already in the log. */
    @JavascriptInterface public int restoreLog(String json) {
        int added = 0;
        try {
            HashSet<String> have = new HashSet<>();
            JSONArray now = new JSONArray(log(100000)), list = new JSONArray(json);
            for (int i = 0; i < now.length(); i++) have.add(U.key(now.getJSONObject(i).getString("n")) + now.getJSONObject(i).getLong("date"));
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.getJSONObject(i);
                if (!have.add(U.key(o.getString("n")) + o.getLong("date"))) continue;
                ContentValues v = new ContentValues();
                v.put("number", o.getString("n"));
                v.put("type", o.getInt("type"));
                v.put("date", o.getLong("date"));
                v.put("duration", o.getLong("dur"));
                v.put("new", 0);
                a.getContentResolver().insert(CallLog.Calls.CONTENT_URI, v);
                added++;
            }
        } catch (Exception ignored) { }
        return added;
    }

    // ---- calling

    @JavascriptInterface public void place(String number) {
        a.runOnUiThread(() -> {
            if (number.isEmpty()) return;
            if (!U.has(a, Manifest.permission.CALL_PHONE)) { a.js("toast('فعّل الأذونات أولاً من الإعدادات')"); return; }
            try { a.getSystemService(TelecomManager.class).placeCall(Uri.fromParts("tel", number, null), new Bundle()); }
            catch (Exception e) { a.js("toast('تعذر الاتصال')"); }
        });
    }

    @JavascriptInterface public void voicemail() {
        a.runOnUiThread(() -> {
            try { a.getSystemService(TelecomManager.class).placeCall(Uri.fromParts("voicemail", "", null), new Bundle()); }
            catch (Exception e) { a.js("toast('البريد الصوتي غير متاح')"); }
        });
    }

    @JavascriptInterface public void sms(String number) { a.open(new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", number, null)), 0); }

    @JavascriptInterface public String callState() { return CallService.state(a); }
    @JavascriptInterface public void answer() { a.runOnUiThread(CallService::answer); }
    @JavascriptInterface public void reject(String message) { a.runOnUiThread(() -> CallService.reject(message.isEmpty() ? null : message)); }
    @JavascriptInterface public void hangup() { a.runOnUiThread(CallService::hangup); }
    @JavascriptInterface public void hold(boolean on) { a.runOnUiThread(() -> CallService.hold(on)); }
    @JavascriptInterface public void mute(boolean on) { a.runOnUiThread(() -> CallService.mute(on)); }
    @JavascriptInterface public void route(String r) { a.runOnUiThread(() -> CallService.route(r)); }
    @JavascriptInterface public void dtmf(String d) { if (!d.isEmpty()) a.runOnUiThread(() -> CallService.dtmf(d.charAt(0))); }
    @JavascriptInterface public void swap() { a.runOnUiThread(CallService::swap); }
    @JavascriptInterface public void merge() { a.runOnUiThread(CallService::merge); }
    @JavascriptInterface public void pickSim(int i) { a.runOnUiThread(() -> CallService.pick(i)); }
    @JavascriptInterface public void addCall() {
        a.open(new Intent(a, MainActivity.class).setAction(Intent.ACTION_DIAL).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), 0);
    }
    @JavascriptInterface public boolean inCall() { return CallService.busy(); }
    @JavascriptInterface public void showCall() { a.open(new Intent(a, CallActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), 0); }

    // ---- stored settings

    private static boolean secret(String k) { return Arrays.asList(PRIVATE).contains(k); }
    @JavascriptInterface public String get(String k, String d) { return k.startsWith("pin") ? d : U.prefs(a).getString(k, d); }
    @JavascriptInterface public void set(String k, String v) { if (!secret(k)) U.prefs(a).edit().putString(k, v).apply(); }
    @JavascriptInterface public String pending() {
        MainActivity m = main();
        if (m == null) return "";
        String p = m.pending;
        m.pending = "";
        return p;
    }

    // ---- reminders

    @JavascriptInterface public void remind(String number, String name, double at, String text) {
        U.channels(a);
        Reminders.add(a, number, name, (long) at, text);
    }
    @JavascriptInterface public void unremind(double id) { Reminders.remove(a, (long) id); }
    @JavascriptInterface public String reminders() { return Reminders.all(a).toString(); }

    // ---- lock

    private static String hash(String salt, String pin) {
        try {
            byte[] h = (salt + pin).getBytes("UTF-8");
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            for (int i = 0; i < 20000; i++) h = md.digest(h);
            return android.util.Base64.encodeToString(h, android.util.Base64.NO_WRAP);
        } catch (Exception e) { return ""; }
    }
    @JavascriptInterface public boolean hasPin() { return !U.prefs(a).getString("pinHash", "").isEmpty(); }
    @JavascriptInterface public boolean checkPin(String pin) {
        return hash(U.prefs(a).getString("pinSalt", ""), pin).equals(U.prefs(a).getString("pinHash", ""));
    }
    /** An empty new code removes the lock; changing or removing needs the old code. */
    @JavascriptInterface public boolean setPin(String old, String pin) {
        if (hasPin() && !checkPin(old)) return false;
        if (pin.isEmpty()) U.prefs(a).edit().remove("pinHash").remove("pinSalt").apply();
        else {
            byte[] s = new byte[16];
            new SecureRandom().nextBytes(s);
            String salt = android.util.Base64.encodeToString(s, android.util.Base64.NO_WRAP);
            U.prefs(a).edit().putString("pinSalt", salt).putString("pinHash", hash(salt, pin)).apply();
        }
        return true;
    }
    @JavascriptInterface public boolean canBiometric() {
        return a.getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_FINGERPRINT);
    }
    @JavascriptInterface public void biometric() {
        a.runOnUiThread(() -> new BiometricPrompt.Builder(a).setTitle("فتح الهاتف")
                .setNegativeButton("استخدم الرمز", a.getMainExecutor(), (d, w) -> { })
                .build().authenticate(new CancellationSignal(), a.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { a.js("window.unlocked&&unlocked()"); }
                }));
    }

    // ---- files, pictures, sounds

    @JavascriptInterface public void exportBackup(String json, String name) {
        if (main() == null) return;
        main().exporting = json;
        a.open(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                .putExtra(Intent.EXTRA_TITLE, name), MainActivity.EXPORT);
    }
    @JavascriptInterface public void importBackup() {
        a.open(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), MainActivity.IMPORT);
    }
    @JavascriptInterface public String imported() {
        MainActivity m = main();
        if (m == null) return "";
        String s = m.imported;
        m.imported = "";
        return s;
    }
    @JavascriptInterface public void pickWall() {
        a.open(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE), MainActivity.PICK);
    }
    @JavascriptInterface public void soundSettings() { a.open(new Intent(Settings.ACTION_SOUND_SETTINGS), 0); }
    @JavascriptInterface public synchronized void tone(String d) {
        int i = "0123456789*#".indexOf(d);
        if (i < 0 || a.getSystemService(AudioManager.class).getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return;
        try {
            if (tones == null) tones = new ToneGenerator(AudioManager.STREAM_DTMF, 60);
            tones.startTone(i < 10 ? i : i == 10 ? ToneGenerator.TONE_DTMF_S : ToneGenerator.TONE_DTMF_P, 120);
        } catch (RuntimeException ignored) { }
    }
    @JavascriptInterface public void copy(String t) { a.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("number", t)); }
}
