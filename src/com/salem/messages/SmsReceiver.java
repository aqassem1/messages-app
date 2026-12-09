package com.salem.messages;

import android.content.*;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import org.json.*;

public class SmsReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(i);
        if (parts == null || parts.length == 0) return;
        StringBuilder text = new StringBuilder();
        for (SmsMessage p : parts) text.append(p.getMessageBody());
        String from = parts[0].getOriginatingAddress(), body = text.toString();
        if (from == null) from = "unknown";
        if (Sms.isBlocked(c, from, body)) {
            try {
                JSONArray held = new JSONArray(Sms.prefs(c).getString("held", "[]"));
                held.put(new JSONObject().put("a", from).put("body", body).put("date", System.currentTimeMillis()));
                Sms.prefs(c).edit().putString("held", held.toString()).apply();
                if ("1".equals(Sms.prefs(c).getString("notifyHeld", "0"))) Sms.notify(c, from, "تم حجب رسالة");
            } catch (JSONException ignored) { }
            return;
        }
        ContentValues v = new ContentValues();
        v.put("address", from);
        v.put("body", body);
        v.put("date", System.currentTimeMillis());
        v.put("date_sent", parts[0].getTimestampMillis());
        v.put("read", 0);
        c.getContentResolver().insert(Telephony.Sms.Inbox.CONTENT_URI, v);
        Sms.notify(c, from, body);
    }
}
