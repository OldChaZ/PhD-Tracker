package org.phdtracker.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

/** Only schedule information crosses into preferences. No reading or writing data is needed. */
public final class ReminderReceiver extends BroadcastReceiver {
    private static final String ALARM = "org.phdtracker.app.ALARM";
    private static final String[] AREAS = {"reading", "writing", "exercise"};
    private static final String TIMER = "timer";
    private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
    private static final Handler countdown = new Handler(Looper.getMainLooper());

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences("alerts", Context.MODE_PRIVATE);
    }

    static void replace(Context context, JSONObject request) throws JSONException {
        SharedPreferences.Editor update = preferences(context).edit();
        for (String area : AREAS) update.remove(area);
        JSONArray daily = request.getJSONArray("daily");
        String today = LocalDate.now().toString();
        Set<String> rest = new HashSet<>();
        for (int i = 0; i < daily.length(); i++) {
            JSONObject rule = daily.getJSONObject(i);
            String area = rule.getString("area");
            String time = rule.getString("time");
            if (!area.matches("reading|writing|exercise") ||
                    !time.matches("([01][0-9]|2[0-3]):[0-5][0-9]")) continue;
            update.putString(area, time);
            update.putString(area + ".skip", rule.optBoolean("skipToday") ? today : "");
            JSONArray dates = rule.optJSONArray("restDays");
            if ("exercise".equals(area) && dates != null) {
                for (int j = 0; j < dates.length(); j++) rest.add(dates.getString(j));
            }
        }
        update.putStringSet("rest", rest).putLong(TIMER, request.optLong("timer"))
                .putBoolean("sound", request.optBoolean("sound")).apply();
        reschedule(context.getApplicationContext());
    }

    // Recompute each occurrence in local wall time, including after travel and DST.
    private static long nextDaily(SharedPreferences prefs, String area) {
        String time = prefs.getString(area, null);
        if (time == null) return 0;
        LocalTime localTime = LocalTime.parse(time);
        ZoneId zone = ZoneId.systemDefault();
        LocalDate day = LocalDate.now(zone);
        String skip = prefs.getString(area + ".skip", "");
        Set<String> rest = "exercise".equals(area)
                ? prefs.getStringSet("rest", Collections.emptySet()) : Collections.emptySet();
        long now = System.currentTimeMillis();
        while (true) {
            long at = day.atTime(localTime).atZone(zone).toInstant().toEpochMilli();
            if (at > now && !skip.equals(day.toString()) && !rest.contains(day.toString())) return at;
            day = day.plusDays(1);
        }
    }

    private static void reschedule(Context context) {
        SharedPreferences prefs = preferences(context);
        for (String area : AREAS) schedule(context, area, nextDaily(prefs, area));
        long end = prefs.getLong(TIMER, 0);
        countdown.removeCallbacksAndMessages(null);
        long delay = end - System.currentTimeMillis();
        schedule(context, TIMER, delay > 0 ? end : 0);
        // A process-local callback keeps short rests responsive while Android batches
        // alarms. The system alarm survives normal process eviction.
        if (delay > 0) countdown.postDelayed(() -> deliver(context, TIMER, end), delay);
    }

    private static PendingIntent alarmIntent(Context context, String area, long at) {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(ALARM)
                .putExtra("area", area).putExtra("at", at);
        return PendingIntent.getBroadcast(context, area.hashCode(), intent, FLAGS);
    }

    private static void schedule(Context context, String area, long at) {
        SharedPreferences prefs = preferences(context);
        prefs.edit().putLong(area + ".next", at).apply();
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = alarmIntent(context, area, at);
        if (at <= 0) {
            alarms.cancel(alarm);
            return;
        }
        // No special exact-alarm access is requested. Newer Android releases may batch alerts.
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
                return;
            } catch (SecurityException revoked) { /* Access may change between calls. */ }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, alarm);
    }

    @Override public void onReceive(Context context, Intent intent) {
        if (ALARM.equals(intent.getAction())) {
            deliver(context, intent.getStringExtra("area"), intent.getLongExtra("at", 0));
        } else {
            reschedule(context.getApplicationContext());
        }
    }

    private static void deliver(Context context, String area, long at) {
        SharedPreferences prefs = preferences(context);
        if (area == null || at <= 0 || prefs.getLong(area + ".next", 0) != at) return;
        boolean timer = TIMER.equals(area);
        if (timer) {
            prefs.edit().remove(TIMER).apply();
            countdown.removeCallbacksAndMessages(null);
            schedule(context, area, 0);
            if (System.currentTimeMillis() - at > 60000) return;
        } else {
            String day = Instant.ofEpochMilli(at).atZone(ZoneId.systemDefault()).toLocalDate().toString();
            prefs.edit().putString(area + ".skip", day).apply();
            schedule(context, area, nextDaily(prefs, area));
            if (!day.equals(LocalDate.now().toString())) return;
        }
        // JavaScript already displays in-app alerts while the tracker is visible.
        if (!MainActivity.visible) show(context, area, !timer || prefs.getBoolean("sound", false));
    }

    static void show(Context context, String kind, boolean sound) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (!manager.areNotificationsEnabled()) return;
        String area = kind;
        String message;
        switch (kind) {
            case "reading": message = "Time to read"; break;
            case "writing": message = "Time to write"; break;
            case "exercise": message = "Time for your workout"; break;
            case TIMER: area = "exercise"; message = "Rest complete"; break;
            case "test": area = "overview"; message = "Test notification"; break;
            default: return;
        }
        boolean timer = TIMER.equals(kind);
        String channel = timer ? (sound ? "rest" : "quiet-rest") : "daily";
        String label = timer ? (sound ? "Rest timer" : "Silent rest timer") : "Daily reminders";
        NotificationChannel settings = new NotificationChannel(channel, label,
                sound ? NotificationManager.IMPORTANCE_DEFAULT : NotificationManager.IMPORTANCE_LOW);
        if (!sound) settings.setSound(null, null);
        manager.createNotificationChannel(settings);
        Intent open = new Intent(context, MainActivity.class).setFlags(
                Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("area", area);
        int id = kind.hashCode();
        Notification notification = new Notification.Builder(context, channel)
                .setSmallIcon(android.R.drawable.ic_popup_reminder)
                .setContentTitle("PhD Tracker")
                .setContentText(message)
                .setContentIntent(PendingIntent.getActivity(context, id, open, FLAGS))
                .setAutoCancel(true)
                .build();
        try {
            manager.notify(id, notification);
        } catch (SecurityException revoked) { /* In-app alerts still work. */ }
    }
}
