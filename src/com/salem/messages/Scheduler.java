package com.salem.messages;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import org.json.*;

/** Keeps scheduled messages in preferences and arms one alarm for each. */
final class Scheduler {
    static synchronized JSONArray list(Context c) {
        try { return new JSONArray(Sms.prefs(c).getString("sched", "[]")); }
        catch (JSONException e) { return new JSONArray(); }
    }

    static synchronized void add(Context c, String address, String body, long at, int sub) {
        try {
            JSONObject o = new JSONObject().put("id", System.currentTimeMillis()).put("a", address).put("body", body).put("at", at).put("sub", sub);
            save(c, list(c).put(o));
            arm(c, o.getLong("id"), at);
        } catch (JSONException ignored) { }
    }

    /** Removes the entry and returns it, or null if it was already gone. */
    static synchronized JSONObject remove(Context c, long id) {
        JSONArray old = list(c), keep = new JSONArray();
        JSONObject found = null;
        for (int i = 0; i < old.length(); i++) {
            JSONObject o = old.optJSONObject(i);
            if (o != null && o.optLong("id") == id) found = o; else keep.put(o);
        }
        save(c, keep);
        c.getSystemService(AlarmManager.class).cancel(intent(c, id));
        return found;
    }

    static void armAll(Context c) {
        JSONArray l = list(c);
        for (int i = 0; i < l.length(); i++) {
            JSONObject o = l.optJSONObject(i);
            if (o != null) arm(c, o.optLong("id"), o.optLong("at"));
        }
    }

    private static void save(Context c, JSONArray l) { Sms.prefs(c).edit().putString("sched", l.toString()).commit(); }

    private static PendingIntent intent(Context c, long id) {
        Intent i = new Intent(c, AlarmReceiver.class).setData(Uri.parse("sched:" + id));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void arm(Context c, long id, long at) {
        AlarmManager m = c.getSystemService(AlarmManager.class);
        if (Build.VERSION.SDK_INT < 31 || m.canScheduleExactAlarms()) m.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(c, id));
        else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent(c, id));
    }
}
