package com.salem.messages;

import android.content.*;

/** This version does not download MMS; it only tells the user one arrived. */
public class MmsReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        Sms.notify(c, "MMS", "وصلتك رسالة وسائط. هذه النسخة لا تعرضها، بدّل تطبيق الرسائل الافتراضي لاستقبالها.");
    }
}
