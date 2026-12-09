package com.salem.messages;

import android.content.*;

/** Alarms are lost on restart and on app update, so arm them again. Overdue messages are sent right away. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) { Scheduler.armAll(c); }
}
