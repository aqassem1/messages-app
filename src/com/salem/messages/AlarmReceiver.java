package com.salem.messages;

import android.content.*;
import org.json.JSONObject;

public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (i.getData() == null) return;
        JSONObject o = Scheduler.remove(c, Long.parseLong(i.getData().getSchemeSpecificPart()));
        if (o != null) Sms.send(c, o.optString("a"), o.optString("body"), o.optInt("sub", -1));
    }
}
