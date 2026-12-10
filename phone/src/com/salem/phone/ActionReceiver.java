package com.salem.phone;

import android.content.*;

public class ActionReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if ("remind".equals(a)) {
            try { Reminders.fire(c, Long.parseLong(i.getData().getSchemeSpecificPart())); } catch (Exception ignored) { }
        } else if ("hangup".equals(a)) CallService.hangup();
        else if ("decline".equals(a)) CallService.reject(null);
    }
}
