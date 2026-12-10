package com.salem.phone;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.telecom.Call;
import android.telecom.CallScreeningService;
import android.telephony.TelephonyManager;
import org.json.*;
import java.util.Calendar;

/** Rejects unwanted incoming calls before they ring, leaving no notification and no call log entry. */
public class ScreenService extends CallScreeningService {
    @Override public void onScreenCall(Call.Details d) {
        if (d.getCallDirection() != Call.Details.DIRECTION_INCOMING) { respondToCall(d, new CallResponse.Builder().build()); return; }
        String number = d.getHandle() == null ? "" : d.getHandle().getSchemeSpecificPart();
        String why = null;
        try { why = reason(number); } catch (Exception ignored) { }
        CallResponse.Builder r = new CallResponse.Builder();
        if (why != null) {
            r.setDisallowCall(true).setRejectCall(true).setSkipCallLog(true).setSkipNotification(true);
            record(number, why);
        }
        respondToCall(d, r.build());
        if (why != null) {
            Context app = getApplicationContext();
            Handler h = new Handler(Looper.getMainLooper());
            for (long wait : new long[]{1500, 5000}) h.postDelayed(() -> U.purgeBlocked(app), wait);
        }
    }

    private String reason(String number) throws JSONException {
        String key = U.key(number);
        JSONArray list = new JSONArray(U.prefs(this).getString("blockList", "[]"));
        for (int i = 0; i < list.length(); i++) if (!key.isEmpty() && U.key(list.getString(i)).equals(key)) return "قائمة المحظورين";
        if (number.isEmpty()) return U.on(this, "bHidden") ? "رقم مخفي" : null;
        String[] contact = U.contact(this, number);
        String why = null;
        if (U.on(this, "bUnknown") && contact == null) why = "غير مسجل";
        if (why == null && U.on(this, "bIntl") && contact == null && international(number)) why = "رقم دولي";
        if (why == null) {
            JSONArray p = new JSONArray(U.prefs(this).getString("prefixes", "[]"));
            for (int i = 0; i < p.length(); i++) if (!p.getString(i).isEmpty() && number.replace(" ", "").startsWith(p.getString(i))) why = "بداية " + p.getString(i);
        }
        if (why == null && U.on(this, "bQuiet") && quiet() && (contact == null || !"1".equals(contact[2]))) why = "وقت الهدوء";
        // Someone who rings again within three minutes may have something urgent.
        if (why != null && U.on(this, "bRepeat") && !why.startsWith("بداية") && calledJustNow(key)) return null;
        return why;
    }

    private boolean international(String n) {
        n = n.replace(" ", "");
        if (n.startsWith("00")) n = "+" + n.substring(2);
        if (!n.startsWith("+")) return false;
        String iso = getSystemService(TelephonyManager.class).getSimCountryIso().toLowerCase();
        String[][] codes = {{"sa", "966"}, {"ye", "967"}, {"ae", "971"}, {"kw", "965"}, {"qa", "974"}, {"bh", "973"}, {"om", "968"},
                {"eg", "20"}, {"jo", "962"}, {"iq", "964"}, {"sy", "963"}, {"lb", "961"}, {"sd", "249"}, {"ma", "212"}, {"us", "1"}, {"gb", "44"}, {"tr", "90"}};
        for (String[] c : codes) if (c[0].equals(iso)) return !n.startsWith("+" + c[1]);
        return false;
    }

    private boolean quiet() {
        int h = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        int from = Integer.parseInt(U.prefs(this).getString("quietFrom", "0")), to = Integer.parseInt(U.prefs(this).getString("quietTo", "7"));
        return from <= to ? h >= from && h < to : h >= from || h < to;
    }

    private boolean calledJustNow(String key) throws JSONException {
        JSONArray log = new JSONArray(U.prefs(this).getString("blockedLog", "[]"));
        long since = System.currentTimeMillis() - 180000;
        for (int i = 0; i < log.length(); i++) {
            JSONObject o = log.getJSONObject(i);
            if (o.optLong("t") > since && U.key(o.optString("n")).equals(key)) return true;
        }
        return false;
    }

    private void record(String number, String why) {
        try {
            JSONArray old = new JSONArray(U.prefs(this).getString("blockedLog", "[]")), out = new JSONArray();
            out.put(new JSONObject().put("n", number).put("t", System.currentTimeMillis()).put("why", why));
            for (int i = 0; i < old.length() && i < 199; i++) out.put(old.get(i));
            U.prefs(this).edit().putString("blockedLog", out.toString()).apply();
        } catch (JSONException ignored) { }
    }
}
