package com.salem.messages;

import android.app.Activity;
import android.content.*;
import android.provider.Telephony;

public class StatusReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (i.getData() == null) return;
        ContentValues v = new ContentValues();
        boolean ok = getResultCode() == Activity.RESULT_OK;
        String what = String.valueOf(i.getAction());
        if (what.equals("sent") || what.startsWith("part")) {
            if (ok && !what.equals("sent")) return;
            if (ok) { // keep "failed" if an earlier part of a long message did not go out
                c.getContentResolver().update(i.getData(), type(Telephony.Sms.MESSAGE_TYPE_SENT),
                        "type!=" + Telephony.Sms.MESSAGE_TYPE_FAILED, null);
                return;
            }
            v.put("type", Telephony.Sms.MESSAGE_TYPE_FAILED);
        } else if (ok) {
            v.put("status", Telephony.Sms.STATUS_COMPLETE);
            v.put("date_sent", System.currentTimeMillis()); // used as the delivery time of outgoing messages
        } else return;
        c.getContentResolver().update(i.getData(), v, null, null);
    }

    private static ContentValues type(int type) {
        ContentValues v = new ContentValues();
        v.put("type", type);
        return v;
    }
}
