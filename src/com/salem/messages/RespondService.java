package com.salem.messages;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

public class RespondService extends Service {
    @Override public int onStartCommand(Intent i, int flags, int id) {
        if (i != null && i.getData() != null) {
            CharSequence text = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
            if (text != null) Sms.send(this, i.getData().getSchemeSpecificPart(), text.toString(), -1);
        }
        stopSelf(id);
        return START_NOT_STICKY;
    }
    @Override public IBinder onBind(Intent i) { return null; }
}
