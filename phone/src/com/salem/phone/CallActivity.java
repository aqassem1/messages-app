package com.salem.phone;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

public class CallActivity extends WebActivity {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable close = () -> { if (!CallService.busy()) finishAndRemoveTask(); };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        CallService.screen = this;
        load("#call");
        answerIfAsked(getIntent());
        if (!CallService.busy()) finishAndRemoveTask();
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); answerIfAsked(i); changed(); }
    @Override protected void onResume() { super.onResume(); CallService.screen = this; if (!CallService.busy()) finishAndRemoveTask(); else changed(); }
    @Override protected void onDestroy() { if (CallService.screen == this) CallService.screen = null; super.onDestroy(); }
    @Override public void onBackPressed() { moveTaskToBack(true); }

    private void answerIfAsked(Intent i) { if (i.getBooleanExtra("answer", false)) CallService.answer(); }

    void changed() {
        js("window.callChanged&&callChanged()");
        main.removeCallbacks(close);
        if (!CallService.busy()) main.postDelayed(close, 900);
    }
}
