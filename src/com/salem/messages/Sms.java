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

    static String key(String number) {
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

    static void send(Context c, String address, String body) {
        ContentValues v = new ContentValues();
        v.put("address", address);
        v.put("body", body);
        v.put("date", System.currentTimeMillis());
        v.put("read", 1);
        v.put("type", Telephony.Sms.MESSAGE_TYPE_OUTBOX);
        v.put("status", Telephony.Sms.STATUS_NONE);
        Uri uri = c.getContentResolver().insert(Telephony.Sms.CONTENT_URI, v);
        if (uri == null) return;
        try {
            SmsManager m = SmsManager.getDefault();
            ArrayList<String> parts = m.divideMessage(body);
            ArrayList<PendingIntent> sent = new ArrayList<>(), delivered = new ArrayList<>();
            for (int i = 0; i < parts.size(); i++) {
                boolean last = i == parts.size() - 1;
                sent.add(last ? status(c, uri, "sent") : null);
                delivered.add(last ? status(c, uri, "delivered") : null);
            }
            m.sendMultipartTextMessage(address, null, parts, sent, delivered);
        } catch (Exception e) {
            ContentValues f = new ContentValues();
            f.put("type", Telephony.Sms.MESSAGE_TYPE_FAILED);
            c.getContentResolver().update(uri, f, null, null);
        }
    }

    private static PendingIntent status(Context c, Uri uri, String what) {
        Intent i = new Intent(c, StatusReceiver.class).setAction(what).setData(uri);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void notify(Context c, String from, String body) {
        NotificationManager n = c.getSystemService(NotificationManager.class);
        n.createNotificationChannel(new NotificationChannel("sms", "الرسائل", NotificationManager.IMPORTANCE_HIGH));
        Intent open = new Intent(c, MainActivity.class).setData(Uri.fromParts("smsto", from, null)).setAction(Intent.ACTION_SENDTO);
        PendingIntent p = PendingIntent.getActivity(c, from.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String name = contactName(c, from);
        n.notify(from.hashCode(), new Notification.Builder(c, "sms")
                .setSmallIcon(android.R.drawable.stat_notify_chat)
                .setContentTitle(name != null ? name : from)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(p).setAutoCancel(true).build());
    }
}
