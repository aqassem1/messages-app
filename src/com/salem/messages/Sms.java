package com.salem.messages;

import android.app.*;
import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract;
import android.provider.Telephony;
import android.telephony.SmsManager;
import org.json.*;
import java.util.ArrayList;

final class Sms {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("app", Context.MODE_PRIVATE); }

    static String contactName(Context c, String number) {
        if (number == null || number.isEmpty()) return null;
        Uri u = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        try (Cursor q = c.getContentResolver().query(u, new String[]{ContactsContract.PhoneLookup.DISPLAY_NAME}, null, null, null)) {
            if (q != null && q.moveToFirst()) return q.getString(0);
        } catch (Exception ignored) { }
        return null;
    }

    private static volatile java.util.Map<String, String> names;

    /** All contact names read in one query, so listing conversations does not query once per sender. */
    static java.util.Map<String, String> names(Context c) {
        java.util.Map<String, String> m = names;
        if (m != null) return m;
        m = new java.util.HashMap<>();
        try (Cursor q = c.getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                new String[]{"display_name", "data1"}, null, null, null)) {
            if (q == null) return m;
            while (q.moveToNext())
                if (q.getString(0) != null && q.getString(1) != null) m.put(key(q.getString(1)), q.getString(0));
        } catch (Exception e) { return m; }
        return names = m;
    }

    static void forgetNames() { names = null; }

    static String hex(String s) {
        StringBuilder out = new StringBuilder();
        for (byte b : s.getBytes(java.nio.charset.StandardCharsets.UTF_8)) out.append(String.format("%02x", b & 0xff));
        return out.toString();
    }

    static String key(String number) {
        if (number.matches("(?s).*\\p{L}.*")) return number.trim().toLowerCase();
        String d = number.replaceAll("[^0-9]", "");
        if (d.isEmpty()) return number.trim().toLowerCase();
        return d.length() > 9 ? d.substring(d.length() - 9) : d;
    }

    static boolean isBlocked(Context c, String from, String body) {
        try {
            JSONArray list = new JSONArray(prefs(c).getString("blocked", "[]"));
            for (int i = 0; i < list.length(); i++)
                if (key(list.getString(i)).equals(key(from))) return true;
        } catch (JSONException ignored) { }
        if (!"1".equals(prefs(c).getString("blockUnknown", "0"))) return false;
        if (contactName(c, from) != null) return false;
        boolean code = body.matches("(?s).*\\b\\d{4,8}\\b.*") && body.matches("(?si).*(code|otp|رمز|كود|التحقق).*");
        return !(code && "1".equals(prefs(c).getString("allowCodes", "1")));
    }

    static void send(Context c, String address, String body, int sub) {
        ContentValues v = new ContentValues();
        v.put("address", address);
        v.put("body", body);
        v.put("date", System.currentTimeMillis());
        v.put("read", 1);
        v.put("type", Telephony.Sms.MESSAGE_TYPE_OUTBOX);
        v.put("status", Telephony.Sms.STATUS_NONE);
        if (sub >= 0) v.put("sub_id", sub);
        Uri uri = c.getContentResolver().insert(Telephony.Sms.CONTENT_URI, v);
        try {
            SmsManager m = sub >= 0 ? SmsManager.getSmsManagerForSubscriptionId(sub) : SmsManager.getDefault();
            ArrayList<String> parts = m.divideMessage(body);
            ArrayList<PendingIntent> sent = new ArrayList<>(), delivered = new ArrayList<>();
            for (int i = 0; i < parts.size(); i++) {
                boolean last = i == parts.size() - 1;
                sent.add(status(c, uri, last ? "sent" : "part" + i));
                delivered.add(last && uri != null ? status(c, uri, "delivered") : null);
            }
            m.sendMultipartTextMessage(address, null, parts, sent, delivered);
        } catch (Exception e) {
            ContentValues f = new ContentValues();
            f.put("type", Telephony.Sms.MESSAGE_TYPE_FAILED);
            if (uri != null) c.getContentResolver().update(uri, f, null, null);
        }
    }

    private static PendingIntent status(Context c, Uri uri, String what) {
        if (uri == null) return null;
        Intent i = new Intent(c, StatusReceiver.class).setAction(what).setData(uri);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static boolean listed(Context c, String list, String number) {
        try {
            JSONArray l = new JSONArray(prefs(c).getString(list, "[]"));
            for (int i = 0; i < l.length(); i++) if (l.getString(i).equals(key(number))) return true;
        } catch (JSONException ignored) { }
        return false;
    }

    static void channels(Context c) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("sms", "الرسائل", NotificationManager.IMPORTANCE_HIGH));
        n.createNotificationChannel(new NotificationChannel("quiet", "رسائل صامتة", NotificationManager.IMPORTANCE_LOW));
    }

    static void notify(Context c, String from, String body) {
        SharedPreferences p = prefs(c);
        if (!"1".equals(p.getString("notif", "1")) || listed(c, "muted", from)) return;
        int hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
        boolean quiet = "1".equals(p.getString("quiet", "0")) && (hour >= 23 || hour < 7)
                && !("1".equals(p.getString("favLoud", "1")) && listed(c, "favPeople", from));
        channels(c);
        Intent open = new Intent(c, MainActivity.class).setData(Uri.fromParts("smsto", from, null)).setAction(Intent.ACTION_SENDTO);
        PendingIntent pi = PendingIntent.getActivity(c, key(from).hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String name = contactName(c, from);
        String text = "1".equals(p.getString("notifText", "1")) ? body : "رسالة جديدة";
        c.getSystemService(NotificationManager.class).notify(key(from).hashCode(), new Notification.Builder(c, quiet ? "quiet" : "sms")
                .setSmallIcon(android.R.drawable.stat_notify_chat)
                .setContentTitle(name != null ? name : from)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setVisibility(Notification.VISIBILITY_PRIVATE)
                .setContentIntent(pi).setAutoCancel(true).build());
    }
}
