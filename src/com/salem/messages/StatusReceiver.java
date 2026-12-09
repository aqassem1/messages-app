package com.salem.messages;

import android.app.Activity;
import android.content.*;
import android.provider.Telephony;

public class StatusReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (i.getData() == null) return;
        ContentValues v = new ContentValues();
        boolean ok = getResultCode() == Activity.RESULT_OK;
        if ("sent".equals(i.getAction()))
            v.put("type", ok ? Telephony.Sms.MESSAGE_TYPE_SENT : Telephony.Sms.MESSAGE_TYPE_FAILED);
        else if (ok) {
            v.put("status", Telephony.Sms.STATUS_COMPLETE);
            v.put("date_sent", System.currentTimeMillis()); // used as the delivery time of outgoing messages
        } else return;
        c.getContentResolver().update(i.getData(), v, null, null);
    }
}
