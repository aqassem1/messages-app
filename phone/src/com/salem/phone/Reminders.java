package com.salem.phone;

import android.app.*;
import android.content.*;
import android.net.Uri;
import org.json.*;

/** Call-back reminders, kept in preferences and armed with the system alarm clock. */
final class Reminders {
    static synchronized JSONArray all(Context c) {
        try { return new JSONArray(U.prefs(c).getString("reminders", "[]")); }
        catch (JSONException e) { return new JSONArray(); }
    }

    static synchronized void add(Context c, String number, String name, long at, String text) {
        try {
            JSONObject o = new JSONObject().put("id", System.currentTimeMillis()).put("n", number).put("name", name).put("at", at).put("text", text);
            U.prefs(c).edit().putString("reminders", all(c).put(o).toString()).apply();
            arm(c, o);
        } catch (JSONException ignored) { }
    }

    static synchronized void remove(Context c, long id) {
        JSONArray a = all(c), keep = new JSONArray();
        for (int i = 0; i < a.length(); i++) if (a.optJSONObject(i).optLong("id") != id) keep.put(a.optJSONObject(i));
        U.prefs(c).edit().putString("reminders", keep.toString()).apply();
        c.getSystemService(AlarmManager.class).cancel(intent(c, id));
    }

    static void armAll(Context c) {
        JSONArray a = all(c);
        for (int i = 0; i < a.length(); i++) arm(c, a.optJSONObject(i));
    }

    private static PendingIntent intent(Context c, long id) {
        Intent i = new Intent(c, ActionReceiver.class).setAction("remind").setData(Uri.parse("remind:" + id));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void arm(Context c, JSONObject o) {
        if (o.optLong("at") < System.currentTimeMillis() - 60000) return;
        AlarmManager m = c.getSystemService(AlarmManager.class);
        try { m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, o.optLong("at"), intent(c, o.optLong("id"))); }
        catch (SecurityException e) { m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, o.optLong("at"), intent(c, o.optLong("id"))); }
    }

    static void fire(Context c, long id) {
        JSONArray a = all(c);
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o.optLong("id") != id) continue;
            U.channels(c);
            Intent dial = new Intent(c, MainActivity.class).setAction(Intent.ACTION_DIAL).setData(Uri.fromParts("tel", o.optString("n"), null));
            Notification n = new Notification.Builder(c, "remind").setSmallIcon(android.R.drawable.sym_action_call)
                    .setContentTitle("اتصل على " + o.optString("name")).setContentText(o.optString("text"))
                    .setContentIntent(PendingIntent.getActivity(c, (int) id, dial, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                    .setAutoCancel(true).build();
            c.getSystemService(NotificationManager.class).notify((int) id, n);
            remove(c, id);
            return;
        }
    }
}
