package com.salem.phone;

import android.app.*;
import android.content.*;
import android.hardware.*;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.Uri;
import android.os.*;
import android.speech.tts.TextToSpeech;
import android.telecom.*;
import org.json.*;
import java.util.*;

/** The system hands every call to this service while the app is the default phone app. */
public class CallService extends InCallService implements SensorEventListener {
    private static CallService me;
    private static final ArrayList<Call> calls = new ArrayList<>();
    static CallActivity screen;
    private final Handler main = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock proximity;
    private boolean ringingExtras, torch;
    private String torchId;
    private TextToSpeech tts;

    private final Call.Callback callback = new Call.Callback() {
        @Override public void onStateChanged(Call c, int s) { update(); }
        @Override public void onDetailsChanged(Call c, Call.Details d) { update(); }
        @Override public void onConferenceableCallsChanged(Call c, List<Call> l) { update(); }
        @Override public void onChildrenChanged(Call c, List<Call> l) { update(); }
        @Override public void onParentChanged(Call c, Call p) { update(); }
    };

    @Override public void onCreate() { super.onCreate(); me = this; U.channels(this); }
    @Override public void onDestroy() { stopRinging(); proximity(false); calls.clear(); me = null; super.onDestroy(); }

    @Override public void onCallAdded(Call c) {
        calls.add(c);
        c.registerCallback(callback);
        update();
        if (c.getState() != Call.STATE_RINGING || !getSystemService(NotificationManager.class).areNotificationsEnabled()) show();
    }

    @Override public void onCallRemoved(Call c) {
        c.unregisterCallback(callback);
        calls.remove(c);
        update();
    }

    @Override public void onCallAudioStateChanged(CallAudioState s) { update(); }

    private void show() {
        startActivity(new Intent(this, CallActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** The call the user should be looking at: a ringing one first, then the live one. */
    private static Call current() {
        int[][] order = {{Call.STATE_RINGING}, {Call.STATE_SELECT_PHONE_ACCOUNT}, {Call.STATE_DIALING, Call.STATE_CONNECTING}, {Call.STATE_ACTIVE}, {Call.STATE_HOLDING}};
        for (int[] states : order)
            for (Call c : calls) if (c.getParent() == null) for (int s : states) if (c.getState() == s) return c;
        return calls.isEmpty() ? null : calls.get(0);
    }

    private static String number(Call c) {
        Uri u = c.getDetails().getHandle();
        return u == null || !"tel".equals(u.getScheme()) ? "" : u.getSchemeSpecificPart();
    }

    private static String name(Context x, Call c) {
        if (!c.getChildren().isEmpty()) return "مكالمة جماعية";
        String n = number(c);
        String[] found = U.contact(x, n);
        return found != null ? found[0] : n.isEmpty() ? "رقم خاص" : n;
    }

    private void update() {
        Call c = current();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (c == null) {
            nm.cancel(1);
            stopRinging();
            proximity(false);
        } else {
            boolean ringing = c.getState() == Call.STATE_RINGING;
            if (ringing) startRinging(c); else stopRinging();
            CallAudioState audio = getCallAudioState();
            proximity(!ringing && (audio == null || audio.getRoute() == CallAudioState.ROUTE_EARPIECE) && c.getState() != Call.STATE_HOLDING);
            try { nm.notify(1, notification(c, ringing)); } catch (RuntimeException e) { if (ringing) show(); }
        }
        if (screen != null) screen.changed();
    }

    private Notification notification(Call c, boolean ringing) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent open = PendingIntent.getActivity(this, 1, new Intent(this, CallActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags);
        PendingIntent answer = PendingIntent.getActivity(this, 2, new Intent(this, CallActivity.class).putExtra("answer", true).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags);
        PendingIntent decline = PendingIntent.getBroadcast(this, 3, new Intent(this, ActionReceiver.class).setAction("decline"), flags);
        PendingIntent end = PendingIntent.getBroadcast(this, 4, new Intent(this, ActionReceiver.class).setAction("hangup"), flags);
        String who = name(this, c);
        Notification.Builder b = new Notification.Builder(this, ringing ? "incoming" : "ongoing")
                .setSmallIcon(android.R.drawable.sym_action_call).setContentIntent(open).setOngoing(true).setCategory(Notification.CATEGORY_CALL);
        if (ringing) b.setFullScreenIntent(open, true);
        if (Build.VERSION.SDK_INT >= 31) {
            Person p = new Person.Builder().setName(who).setImportant(true).build();
            b.setStyle(ringing ? Notification.CallStyle.forIncomingCall(p, decline, answer) : Notification.CallStyle.forOngoingCall(p, end));
            if (!ringing) b.setFullScreenIntent(open, false);
        } else {
            b.setContentTitle(who).setContentText(ringing ? "مكالمة واردة" : "مكالمة جارية");
            if (ringing) b.addAction(new Notification.Action.Builder(null, "رفض", decline).build()).addAction(new Notification.Action.Builder(null, "رد", answer).build());
            else b.addAction(new Notification.Action.Builder(null, "إنهاء", end).build());
        }
        return b.build();
    }

    // ---- extras while ringing: flip to silence, flashing torch, spoken caller name

    private final Runnable blink = new Runnable() {
        @Override public void run() {
            torch = !torch;
            setTorch(torch);
            main.postDelayed(this, 350);
        }
    };

    private void setTorch(boolean on) {
        try {
            CameraManager m = getSystemService(CameraManager.class);
            if (torchId == null) for (String id : m.getCameraIdList())
                if (Boolean.TRUE.equals(m.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) { torchId = id; break; }
            if (torchId != null) m.setTorchMode(torchId, on);
        } catch (Exception ignored) { }
    }

    private void startRinging(Call c) {
        if (ringingExtras) return;
        ringingExtras = true;
        if (U.on(this, "flip")) {
            SensorManager s = getSystemService(SensorManager.class);
            Sensor a = s.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            if (a != null) { faceUpSeen = false; s.registerListener(this, a, SensorManager.SENSOR_DELAY_NORMAL); }
        }
        if (U.on(this, "flash")) main.post(blink);
        if (U.on(this, "speak")) {
            String text = "اتصال من " + name(this, c);
            tts = new TextToSpeech(this, ok -> {
                if (ok != TextToSpeech.SUCCESS || tts == null) return;
                tts.setLanguage(new Locale("ar"));
                tts.speak(text, TextToSpeech.QUEUE_ADD, null, "who");
            });
        }
    }

    private void stopRinging() {
        if (!ringingExtras) return;
        ringingExtras = false;
        getSystemService(SensorManager.class).unregisterListener(this);
        main.removeCallbacks(blink);
        if (torch) { torch = false; setTorch(false); }
        if (tts != null) { tts.shutdown(); tts = null; }
    }

    private boolean faceUpSeen;

    @Override public void onSensorChanged(SensorEvent e) {
        if (e.values[2] > 6) faceUpSeen = true;
        if (faceUpSeen && e.values[2] < -7) {
            try { getSystemService(TelecomManager.class).silenceRinger(); } catch (SecurityException ignored) { }
            main.removeCallbacks(blink);
            if (torch) { torch = false; setTorch(false); }
            if (tts != null) tts.stop();
            getSystemService(SensorManager.class).unregisterListener(this);
        }
    }

    @Override public void onAccuracyChanged(Sensor s, int a) { }

    private void proximity(boolean on) {
        if (proximity == null) {
            PowerManager p = getSystemService(PowerManager.class);
            if (!p.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) return;
            proximity = p.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "phone:near");
        }
        if (on && !proximity.isHeld()) proximity.acquire(3 * 3600_000L);
        if (!on && proximity.isHeld()) proximity.release();
    }

    // ---- what the call screen asks for

    static String state(Context x) {
        JSONObject o = new JSONObject();
        Call c = current();
        try {
            if (c == null || me == null) return o.put("state", "none").toString();
            int s = c.getState();
            String n = number(c);
            String[] found = U.contact(x, n);
            o.put("state", s == Call.STATE_RINGING ? "ringing" : s == Call.STATE_ACTIVE ? "active" : s == Call.STATE_HOLDING ? "holding"
                            : s == Call.STATE_DISCONNECTED || s == Call.STATE_DISCONNECTING ? "ended" : s == Call.STATE_SELECT_PHONE_ACCOUNT ? "pick" : "dialing")
                    .put("number", n).put("name", name(x, c)).put("saved", found != null)
                    .put("photo", found == null || found[1] == null ? "" : found[1])
                    .put("since", c.getDetails().getConnectTimeMillis());
            CallAudioState a = me.getCallAudioState();
            if (a != null) o.put("muted", a.isMuted()).put("speaker", a.getRoute() == CallAudioState.ROUTE_SPEAKER)
                    .put("bt", (a.getSupportedRouteMask() & CallAudioState.ROUTE_BLUETOOTH) != 0).put("onBt", a.getRoute() == CallAudioState.ROUTE_BLUETOOTH);
            for (Call other : calls) if (other != c && other.getParent() == null) {
                o.put("other", name(x, other)).put("canMerge", !c.getConferenceableCalls().isEmpty()
                        || c.getDetails().can(Call.Details.CAPABILITY_MERGE_CONFERENCE));
                break;
            }
            if (s == Call.STATE_SELECT_PHONE_ACCOUNT) {
                JSONArray list = new JSONArray();
                TelecomManager t = x.getSystemService(TelecomManager.class);
                for (PhoneAccountHandle h : t.getCallCapablePhoneAccounts()) {
                    PhoneAccount p = t.getPhoneAccount(h);
                    list.put(p == null ? "شريحة" : String.valueOf(p.getLabel()));
                }
                o.put("accounts", list);
            }
        } catch (JSONException | SecurityException ignored) { }
        return o.toString();
    }

    static boolean busy() { return !calls.isEmpty(); }
    static void answer() { Call c = current(); if (c != null && c.getState() == Call.STATE_RINGING) c.answer(VideoProfile.STATE_AUDIO_ONLY); }
    static void reject(String message) { Call c = current(); if (c != null && c.getState() == Call.STATE_RINGING) c.reject(message != null, message); }
    static void hangup() {
        Call c = current();
        if (c == null) return;
        if (c.getState() == Call.STATE_RINGING) c.reject(false, null); else c.disconnect();
    }
    static void hold(boolean on) { Call c = current(); if (c != null) { if (on) c.hold(); else c.unhold(); } }
    static void mute(boolean on) { if (me != null) me.setMuted(on); }
    static void route(String r) {
        if (me != null) me.setAudioRoute("speaker".equals(r) ? CallAudioState.ROUTE_SPEAKER : "bt".equals(r) ? CallAudioState.ROUTE_BLUETOOTH : CallAudioState.ROUTE_WIRED_OR_EARPIECE);
    }
    static void dtmf(char d) {
        Call c = current();
        if (c == null) return;
        c.playDtmfTone(d);
        new Handler(Looper.getMainLooper()).postDelayed(c::stopDtmfTone, 150);
    }
    static void swap() { for (Call c : calls) if (c.getState() == Call.STATE_HOLDING && c.getParent() == null) { c.unhold(); return; } }
    static void merge() {
        Call c = current();
        if (c == null) return;
        if (!c.getConferenceableCalls().isEmpty()) c.conference(c.getConferenceableCalls().get(0));
        else c.mergeConference();
    }
    static void pick(int i) {
        Call c = current();
        if (c == null || me == null) return;
        try { c.phoneAccountSelected(me.getSystemService(TelecomManager.class).getCallCapablePhoneAccounts().get(i), false); }
        catch (SecurityException | IndexOutOfBoundsException ignored) { }
    }
}
