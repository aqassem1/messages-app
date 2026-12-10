package com.salem.phone;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract;

final class U {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("p", Context.MODE_PRIVATE); }
    static boolean on(Context c, String k) { return "1".equals(prefs(c).getString(k, "")); }
    static boolean has(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    /** Last nine digits, so that 05x and +9665x of the same line match. */
    static String key(String n) {
        if (n == null) return "";
        String d = n.replaceAll("[^0-9*#]", "");
        return d.length() > 9 ? d.substring(d.length() - 9) : d;
    }

    /** {name, photo uri, starred} of a saved number, or null. */
    static String[] contact(Context c, String number) {
        if (number == null || number.isEmpty() || !has(c, Manifest.permission.READ_CONTACTS)) return null;
        Uri u = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        try (Cursor q = c.getContentResolver().query(u, new String[]{"display_name", "photo_uri", "starred"}, null, null, null)) {
            if (q != null && q.moveToFirst()) return new String[]{q.getString(0), q.getString(1), q.getString(2)};
        } catch (Exception ignored) { }
        return null;
    }

    static void channels(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        NotificationChannel in = new NotificationChannel("incoming", "المكالمات الواردة", NotificationManager.IMPORTANCE_HIGH);
        in.setSound(null, null); // the system already plays the ringtone
        m.createNotificationChannel(in);
        m.createNotificationChannel(new NotificationChannel("ongoing", "المكالمة الجارية", NotificationManager.IMPORTANCE_LOW));
        m.createNotificationChannel(new NotificationChannel("remind", "تذكيرات الاتصال", NotificationManager.IMPORTANCE_HIGH));
    }
}
