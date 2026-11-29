// SkillTrack Client-Side Background Session Alarm Engine
// Monitors today's study sessions in real-time, displays on-device notifications, and syncs schedules to the cloud

'use client';

import { useEffect, useRef } from 'react';
import { useSkillTrackStore } from '@/lib/store';
import { extractIanaTimezone } from '@/lib/timezones';
import { StudySession, UserNotificationSettings } from '@/types';

function parseTimeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10));
  return (h || 0) * 60 + (m || 0);
}

function getLocalMinutesInTimezone(timeZone: string): { totalMinutes: number; dateStr: string; dayOfWeek: number } {
  const now = new Date();
  const cleanTz = extractIanaTimezone(timeZone);
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: cleanTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const map: Record<string, string> = {};
    parts.forEach((p) => { map[p.type] = p.value; });
    const h = parseInt(map.hour, 10);
    const m = parseInt(map.minute, 10);

    const dayName = new Intl.DateTimeFormat('en-US', { timeZone: cleanTz, weekday: 'short' }).format(now);
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

    return {
      totalMinutes: h * 60 + m,
      dateStr: `${map.year}-${map.month}-${map.day}`,
      dayOfWeek: dayMap[dayName] ?? now.getDay(),
    };
  } catch {
    const h = now.getHours();
    const m = now.getMinutes();
    return {
      totalMinutes: h * 60 + m,
      dateStr: now.toISOString().split('T')[0],
      dayOfWeek: now.getDay(),
    };
  }
}

export function SessionAlarmEngine() {
  const { todaySessions, settings } = useSkillTrackStore();
  const isCheckingRef = useRef(false);
  const lastSyncTimeRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkSessionsAndSync = async () => {
      if (isCheckingRef.current) return;
      isCheckingRef.current = true;

      try {
        // 1. Read fresh sessions directly from localStorage to catch all updates immediately
        let allSessions: StudySession[] = [];
        try {
          const raw = localStorage.getItem('skilltrack_sessions');
          allSessions = raw ? JSON.parse(raw) : todaySessions;
        } catch {
          allSessions = todaySessions;
        }

        let userSettings: UserNotificationSettings = settings;
        try {
          const rawSett = localStorage.getItem('skilltrack_settings');
          if (rawSett) userSettings = JSON.parse(rawSett);
        } catch {
          userSettings = settings;
        }

        let localLogs: any[] = [];
        try {
          const rawLogs = localStorage.getItem('skilltrack_logs');
          if (rawLogs) localLogs = JSON.parse(rawLogs);
        } catch {}

        let localTasks: any[] = [];
        try {
          const rawTasks = localStorage.getItem('skilltrack_tasks');
          if (rawTasks) localTasks = JSON.parse(rawTasks);
        } catch {}

        const tz = userSettings?.timezone || 'Asia/Kolkata';
        const { totalMinutes: nowMinutes, dateStr, dayOfWeek } = getLocalMinutesInTimezone(tz);
        const beforeOffset = userSettings?.reminder_before_minutes || 10;

        // Filter sessions for today
        const todaysList = allSessions.filter((s) => {
          if (!s.is_active) return false;
          const days = s.days_of_week && s.days_of_week.length > 0 ? s.days_of_week : [0, 1, 2, 3, 4, 5, 6];
          return days.includes(dayOfWeek);
        });

        // 2. Client-side on-device notification triggers
        if ('Notification' in window && Notification.permission === 'granted' && 'serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;

          for (const session of todaysList) {
            const startMinutes = parseTimeToMinutes(session.start_time);
            const endMinutes = parseTimeToMinutes(session.end_time);
            const minutesUntilStart = startMinutes - nowMinutes;

            // Check if this session is already started or completed today
            const isStartedOrCompleted = localLogs.some(
              (l) =>
                l.session_id === session.id &&
                (l.date === dateStr || (typeof l.date === 'string' && l.date.startsWith(dateStr))) &&
                (l.status === 'in_progress' || l.status === 'completed')
            );

            // Advance Reminder: within advance window (suppressed if already started)
            if (!isStartedOrCompleted && minutesUntilStart > 0 && minutesUntilStart <= beforeOffset) {
              const idempotencyKey = `alarm_${session.id}_${dateStr}_before_${beforeOffset}`;
              if (!localStorage.getItem(idempotencyKey)) {
                localStorage.setItem(idempotencyKey, '1');
                reg.showNotification(`🎯 ${session.title} Starts Soon`, {
                  body: `Your ${session.title} session starts in ${minutesUntilStart} minute(s). Get ready!`,
                  icon: '/icons/icon-192x192.png',
                  badge: '/icons/badge-72x72.png',
                  vibrate: [200, 100, 200, 100, 300],
                  tag: idempotencyKey,
                  data: { url: '/schedule' },
                } as any);
              }
            }

            // Session Start & 5-minute recurring reminders until started or completed
            if (
              userSettings?.reminder_at_start &&
              !isStartedOrCompleted &&
              nowMinutes >= startMinutes &&
              nowMinutes <= endMinutes
            ) {
              const minutesPast = nowMinutes - startMinutes;
              const fiveMinBlock = Math.floor(minutesPast / 5) * 5;
              const idempotencyKey = `alarm_${session.id}_${dateStr}_5min_${fiveMinBlock}`;

              if (!localStorage.getItem(idempotencyKey)) {
                localStorage.setItem(idempotencyKey, '1');
                const title =
                  fiveMinBlock === 0
                    ? `⚡ Study Time: ${session.title}`
                    : `⏰ Reminder: ${session.title} Not Started Yet`;
                const body =
                  fiveMinBlock === 0
                    ? `It's time for ${session.title}! Open SkillTrack and tap Start.`
                    : `Your session was scheduled at ${session.start_time} (${fiveMinBlock}m ago). Mark as started or begin studying now!`;

                reg.showNotification(title, {
                  body,
                  icon: '/icons/icon-192x192.png',
                  badge: '/icons/badge-72x72.png',
                  vibrate: [200, 100, 200, 100, 300],
                  tag: idempotencyKey,
                  data: { url: '/schedule' },
                } as any);
              }
            }
          }

          // Check upcoming Daily Tasks on device
          for (const task of localTasks) {
            if (task.date !== dateStr || !task.start_time) continue;
            if (task.status === 'completed' || task.status === 'skipped') continue;

            const tStartMinutes = parseTimeToMinutes(task.start_time);
            const tMinutesUntilStart = tStartMinutes - nowMinutes;

            if (tMinutesUntilStart > 0 && tMinutesUntilStart <= beforeOffset) {
              const idempotencyKey = `alarm_task_${task.id}_${dateStr}_before`;
              if (!localStorage.getItem(idempotencyKey)) {
                localStorage.setItem(idempotencyKey, '1');
                reg.showNotification(`📋 ${task.title} Starts Soon`, {
                  body: `Your "${task.title}" is scheduled to begin in ${tMinutesUntilStart}m.`,
                  icon: '/icons/icon-192x192.png',
                  badge: '/icons/badge-72x72.png',
                  vibrate: [200, 100, 200, 100, 300],
                  tag: idempotencyKey,
                  data: { url: '/tasks' },
                } as any);
              }
            }
          }
        }

        // 3. Periodically sync sessions & push subscription to cloud reminder engine
        const nowMs = Date.now();
        if (nowMs - lastSyncTimeRef.current > 45000 && 'serviceWorker' in navigator) {
          lastSyncTimeRef.current = nowMs;
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();

          const rawUser = localStorage.getItem('skilltrack_user');
          const parsedUser = rawUser ? JSON.parse(rawUser) : null;
          const userId = parsedUser?.id || localStorage.getItem('skilltrack_anon_id') || 'guest-user';

          if (sub) {
            fetch('/api/sessions/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId,
                sessions: allSessions,
                sessionLogs: localLogs,
                dailyTasks: localTasks,
                settings: userSettings,
                subscription: sub.toJSON(),
                deviceName: navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Browser',
              }),
            }).catch(() => {});
          }
        }
      } catch (err) {
        console.warn('[SessionAlarmEngine] Error:', err);
      } finally {
        isCheckingRef.current = false;
      }
    };

    checkSessionsAndSync();
    const interval = setInterval(checkSessionsAndSync, 20000);
    return () => clearInterval(interval);
  }, [todaySessions, settings]);

  return null;
}
