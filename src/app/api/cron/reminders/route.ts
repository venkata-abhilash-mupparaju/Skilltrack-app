import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import { getServiceSupabase } from '@/lib/supabase/server';
import { localSubscriptionsCache } from '@/lib/pwa/subscriptionCache';
import { userSyncCache } from '@/lib/pwa/syncStore';

const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '';
const vapidPrivate = process.env.VAPID_PRIVATE_KEY || '';
const vapidSubject = process.env.VAPID_SUBJECT || 'mailto:notifications@skilltrack.app';
const cronSecret = process.env.CRON_SECRET || '';

if (vapidPublic && vapidPrivate) {
  try {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  } catch (err) {
    console.error('[WebPush Cron] VAPID error:', err);
  }
}

import { extractIanaTimezone } from '@/lib/timezones';

// Convert UTC Date to components in user timezone
function getUserLocalTime(date: Date, timeZone: string) {
  const cleanTz = extractIanaTimezone(timeZone);
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: cleanTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const map: Record<string, string> = {};
    parts.forEach((p) => {
      map[p.type] = p.value;
    });

    const dayName = new Intl.DateTimeFormat('en-US', { timeZone: cleanTz, weekday: 'short' }).format(date);
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

    const hours = parseInt(map.hour, 10);
    const minutes = parseInt(map.minute, 10);

    return {
      dateStr: `${map.year}-${map.month}-${map.day}`,
      hours,
      minutes,
      totalMinutes: hours * 60 + minutes,
      dayOfWeek: dayMap[dayName] ?? 0,
    };
  } catch {
    return {
      dateStr: date.toISOString().split('T')[0],
      hours: date.getUTCHours(),
      minutes: date.getUTCMinutes(),
      totalMinutes: date.getUTCHours() * 60 + date.getUTCMinutes(),
      dayOfWeek: date.getUTCDay(),
    };
  }
}

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10));
  return h * 60 + m;
}

function isInQuietHours(currentMinutes: number, startStr: string, endStr: string): boolean {
  const start = parseTimeToMinutes(startStr);
  const end = parseTimeToMinutes(endStr);
  if (start < end) {
    return currentMinutes >= start && currentMinutes < end;
  } else {
    return currentMinutes >= start || currentMinutes < end;
  }
}

// In-memory duplicate log cache for local fallback
const localNotificationLogs = new Set<string>();

export async function GET(req: NextRequest) {
  return handleCronJob(req);
}

export async function POST(req: NextRequest) {
  return handleCronJob(req);
}

async function handleCronJob(req: NextRequest) {
  // Authorization check (Vercel Cron sets Authorization: Bearer <CRON_SECRET>, or allow simulation tests)
  const authHeader = req.headers.get('authorization');
  const secretParam = req.nextUrl.searchParams.get('secret');
  const isSimulation =
    req.headers.get('x-simulation') === 'true' ||
    req.nextUrl.searchParams.get('simulate') === 'true';

  if (cronSecret && !isSimulation) {
    const isAuthorized =
      (authHeader && authHeader === `Bearer ${cronSecret}`) ||
      (secretParam && secretParam === cronSecret) ||
      req.headers.get('x-vercel-cron') === '1';

    if (!isAuthorized && process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Unauthorized scheduler trigger' }, { status: 401 });
    }
  }

  const supabase = getServiceSupabase();
  const now = new Date();
  const summary = {
    processedUsers: 0,
    remindersSent: 0,
    suppressedQuietHours: 0,
    skippedDuplicate: 0,
    expiredSubscriptionsRemoved: 0,
    timestamp: now.toISOString(),
  };

  try {
    const settingsMap = new Map<string, any>();
    const userSubsMap = new Map<string, any[]>();
    const targetUserIds = new Set<string>();

    // 1. Fetch from Supabase if configured
    if (supabase) {
      const { data: subsList } = await supabase.from('push_subscriptions').select('*');
      const { data: allSettings } = await supabase.from('user_notification_settings').select('*');

      (allSettings || []).forEach((s) => settingsMap.set(s.user_id, s));
      (subsList || []).forEach((sub) => {
        if (!sub.user_id) return;
        const current = userSubsMap.get(sub.user_id) || [];
        current.push(sub);
        userSubsMap.set(sub.user_id, current);
      });

      (allSettings || []).filter((s) => s.enabled).forEach((s) => targetUserIds.add(s.user_id));
      Array.from(userSubsMap.keys()).forEach((uid) => targetUserIds.add(uid));
    }

    // 2. Fetch from active memory sync cache (synced from mobile app)
    for (const [uid, cachedData] of Array.from(userSyncCache.entries())) {
      targetUserIds.add(uid);
      if (!settingsMap.has(uid) && cachedData.settings) {
        settingsMap.set(uid, { user_id: uid, ...cachedData.settings });
      }
      if (cachedData.subscription?.endpoint) {
        const current = userSubsMap.get(uid) || [];
        if (!current.some((s) => s.endpoint === cachedData.subscription?.endpoint)) {
          current.push({
            endpoint: cachedData.subscription.endpoint,
            p256dh: cachedData.subscription.keys.p256dh,
            auth: cachedData.subscription.keys.auth,
          });
          userSubsMap.set(uid, current);
        }
      }
    }

    // 3. Fallback: if userSubsMap has nothing, check localSubscriptionsCache
    if (userSubsMap.size === 0 && localSubscriptionsCache.size > 0) {
      for (const [endpoint, sub] of Array.from(localSubscriptionsCache.entries())) {
        const uid = sub.user_id || 'guest-user';
        targetUserIds.add(uid);
        const current = userSubsMap.get(uid) || [];
        current.push(sub);
        userSubsMap.set(uid, current);
      }
    }

    for (const userId of targetUserIds) {
      summary.processedUsers++;
      const settings = settingsMap.get(userId) || {
        user_id: userId,
        enabled: true,
        timezone: 'Asia/Kolkata',
        reminder_before_minutes: 10,
        reminder_at_start: true,
        reminder_missed: true,
        missed_threshold_minutes: 30,
        daily_summary: true,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      };

      const userTz = settings.timezone || 'Asia/Kolkata';
      const local = getUserLocalTime(now, userTz);

      const inQuiet = settings.quiet_hours_enabled
        ? isInQuietHours(local.totalMinutes, settings.quiet_hours_start, settings.quiet_hours_end)
        : false;

      let sessions: any[] = [];

      // Try database sessions first
      if (supabase) {
        const { data: rawSessions } = await supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', userId)
          .eq('is_active', true);

        sessions = (rawSessions || []).filter((s) => {
          const days = Array.isArray(s.days_of_week) && s.days_of_week.length > 0
            ? s.days_of_week
            : [0, 1, 2, 3, 4, 5, 6];
          return days.includes(local.dayOfWeek);
        });
      }

      // If database has 0 sessions, load from userSyncCache
      if (sessions.length === 0 && userSyncCache.has(userId)) {
        const cached = userSyncCache.get(userId);
        if (cached && Array.isArray(cached.sessions)) {
          sessions = cached.sessions.filter((s: any) => {
            if (!s.is_active) return false;
            const days = Array.isArray(s.days_of_week) && s.days_of_week.length > 0
              ? s.days_of_week
              : [0, 1, 2, 3, 4, 5, 6];
            return days.includes(local.dayOfWeek);
          });
        }
      }

      if (sessions.length === 0) continue;

      const subscriptions = userSubsMap.get(userId) || [];
      if (subscriptions.length === 0) continue;

        for (const session of sessions) {
          const startMinutes = parseTimeToMinutes(session.start_time);
          const endMinutes = parseTimeToMinutes(session.end_time);
          const beforeOffset = settings.reminder_before_minutes || 10;
          const minutesUntilStart = startMinutes - local.totalMinutes;

          // Check if session has already been started or completed
          let isStartedOrCompleted = false;
          if (supabase) {
            const { data: log } = await supabase
              .from('session_logs')
              .select('id, status')
              .eq('user_id', settings.user_id)
              .eq('session_id', session.id)
              .eq('date', local.dateStr)
              .single();
            if (log && (log.status === 'in_progress' || log.status === 'completed')) {
              isStartedOrCompleted = true;
            }
          }

          if (!isStartedOrCompleted && userSyncCache.has(userId)) {
            const cachedLogs = userSyncCache.get(userId)?.sessionLogs || [];
            const log = cachedLogs.find(
              (l: any) => l.session_id === session.id && l.date === local.dateStr
            );
            if (log && (log.status === 'in_progress' || log.status === 'completed')) {
              isStartedOrCompleted = true;
            }
          }

          let reminderType: string | null = null;
          let title = '';
          let body = '';
          let idempotencyKey = '';

          // 1. Advance Reminder (Prior to Session)
          if (minutesUntilStart > 0 && minutesUntilStart <= beforeOffset) {
            if (!isStartedOrCompleted) {
              reminderType = 'before_session';
              title = `🎯 ${session.title} Starts Soon`;
              body = `Your ${session.title} session starts in ${
                minutesUntilStart === beforeOffset ? beforeOffset : minutesUntilStart
              } minutes. Get ready!`;
              idempotencyKey = `${session.id}_${local.dateStr}_before_${beforeOffset}`;
            }
          }
          // 2. Recurring 5-Minute Reminder Until Started (from start_time until end_time)
          else if (
            local.totalMinutes >= startMinutes &&
            local.totalMinutes <= endMinutes &&
            !isStartedOrCompleted
          ) {
            const minutesPast = local.totalMinutes - startMinutes;
            const fiveMinBlock = Math.floor(minutesPast / 5) * 5;
            reminderType = 'recurring_start_reminder';

            if (fiveMinBlock === 0) {
              title = `⚡ Study Time: ${session.title}`;
              body = `It's time for ${session.title}! Tap Start to begin your session.`;
            } else {
              title = `⏰ Start Reminder: ${session.title}`;
              body = `${session.title} was scheduled for ${session.start_time} (${fiveMinBlock}m ago) and has not started yet. Tap Start to begin!`;
            }

            idempotencyKey = `${session.id}_${local.dateStr}_5min_${fiveMinBlock}`;
          }
          // 3. Missed session reminder: after session ends + threshold
          else if (
            settings.reminder_missed &&
            local.totalMinutes >= endMinutes + (settings.missed_threshold_minutes || 30) &&
            local.totalMinutes <= endMinutes + (settings.missed_threshold_minutes || 30) + 15
          ) {
            let isCompleted = false;
            if (supabase) {
              const { data: log } = await supabase
                .from('session_logs')
                .select('id, status')
                .eq('user_id', settings.user_id)
                .eq('session_id', session.id)
                .eq('date', local.dateStr)
                .single();
              isCompleted = log?.status === 'completed';
            }

            if (!isCompleted) {
              reminderType = 'missed_session';
              title = `⚠️ Incomplete Session: ${session.title}`;
              body = `You haven't checked off your ${session.title} session today yet. Keep your streak alive!`;
              idempotencyKey = `${session.id}_${local.dateStr}_missed`;
            }
          }

          if (!reminderType) continue;

          // Strict Idempotency Check
          if (localNotificationLogs.has(idempotencyKey)) {
            summary.skippedDuplicate++;
            continue;
          }

          if (supabase) {
            const { data: existingLog } = await supabase
              .from('notification_logs')
              .select('id')
              .eq('idempotency_key', idempotencyKey)
              .single();

            if (existingLog) {
              summary.skippedDuplicate++;
              continue;
            }
          }
          localNotificationLogs.add(idempotencyKey);

          // Quiet hours suppression
          if (inQuiet) {
            summary.suppressedQuietHours++;
            if (supabase) {
              supabase.from('notification_logs').insert({
                user_id: settings.user_id,
                session_id: session.id,
                notification_type: reminderType,
                scheduled_for: local.dateStr,
                idempotency_key: idempotencyKey,
                title,
                body,
                delivery_status: 'suppressed_quiet_hours',
              }).then();
            }
            continue;
          }

          // Dispatch push notification
          const payload = JSON.stringify({
            title,
            body,
            icon: '/icons/icon-192x192.png',
            badge: '/icons/badge-72x72.png',
            url: '/schedule',
            type: reminderType,
            scheduleId: session.id,
            tag: `session-${session.id}`,
          });

          for (const sub of subscriptions) {
            try {
              await webpush.sendNotification(
                {
                  endpoint: sub.endpoint,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                payload,
                { TTL: 300, urgency: 'high' }
              );
              summary.remindersSent++;
              if (supabase && sub.id) {
                supabase
                  .from('push_subscriptions')
                  .update({ last_used_at: new Date().toISOString() })
                  .eq('id', sub.id)
                  .then();
              }
            } catch (err: any) {
              if (err.statusCode === 410 || err.statusCode === 404) {
                summary.expiredSubscriptionsRemoved++;
                if (supabase && sub.id) {
                  supabase.from('push_subscriptions').delete().eq('id', sub.id).then();
                }
              }
            }
          }

            if (supabase) {
              supabase.from('notification_logs').insert({
                user_id: settings.user_id,
                session_id: session.id,
                notification_type: reminderType,
                scheduled_for: local.dateStr,
                idempotency_key: idempotencyKey,
                title,
                body,
                delivery_status: 'sent',
              }).then();
            }
          }

          // Check upcoming Daily Tasks for push notification reminders
          const cachedUserData = userSyncCache.get(userId);
          const dailyTasks = cachedUserData?.dailyTasks || [];
          for (const task of dailyTasks) {
            if (!task.title || !task.start_time || task.date !== local.dateStr) continue;
            if (task.status === 'completed' || task.status === 'skipped') continue;

            const taskStartMinutes = parseTimeToMinutes(task.start_time);
            const minutesUntil = taskStartMinutes - local.totalMinutes;

            if (minutesUntil >= 0 && minutesUntil <= 10) {
              const taskKey = `task_${task.id}_${local.dateStr}_start`;
              if (localNotificationLogs.has(taskKey)) continue;
              localNotificationLogs.add(taskKey);

              if (!inQuiet) {
                const taskPayload = JSON.stringify({
                  title: `📋 Task Starts Soon: ${task.title}`,
                  body: `Your "${task.title}" (${task.category}) is scheduled at ${task.start_time}. Get ready!`,
                  icon: '/icons/icon-192x192.png',
                  badge: '/icons/badge-72x72.png',
                  url: '/tasks',
                  tag: `task-${task.id}`,
                });

                for (const sub of subscriptions) {
                  try {
                    await webpush.sendNotification(
                      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                      taskPayload,
                      { TTL: 300, urgency: 'high' }
                    );
                    summary.remindersSent++;
                  } catch {}
                }
              }
            }
          }

          // Sunday 8:00 PM Weekly Routine Review Push Reminder
          if (local.dayOfWeek === 0 && local.hours === 20 && local.minutes < 15) {
            const reviewKey = `weekly_review_${settings.user_id}_${local.dateStr}`;
            if (!localNotificationLogs.has(reviewKey)) {
              localNotificationLogs.add(reviewKey);
              if (!inQuiet) {
                const reviewPayload = JSON.stringify({
                  title: `📊 Your Weekly Routine Review is Ready`,
                  body: `Review your study hours, completed tasks, and placement progress for this week!`,
                  icon: '/icons/icon-192x192.png',
                  badge: '/icons/badge-72x72.png',
                  url: '/routine/review',
                  tag: `weekly-review-${local.dateStr}`,
                });

                for (const sub of subscriptions) {
                  try {
                    await webpush.sendNotification(
                      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                      reviewPayload,
                      { TTL: 300, urgency: 'high' }
                    );
                    summary.remindersSent++;
                  } catch {}
                }
              }
            }
          }

          // If simulation was explicitly requested and no reminder was due this minute, simulate the 5-min start reminder
          if (isSimulation && summary.remindersSent === 0 && sessions.length > 0 && subscriptions.length > 0) {
            const simSession = sessions[0];
            const simTitle = `⏰ Start Reminder: ${simSession.title}`;
            const simBody = `[Simulation: 5-min alert] ${simSession.title} was scheduled for ${simSession.start_time} and has not started yet. Tap Start to begin!`;
            const simPayload = JSON.stringify({
              title: simTitle,
              body: simBody,
              icon: '/icons/icon-192x192.png',
              badge: '/icons/badge-72x72.png',
              url: '/schedule',
              type: 'recurring_start_reminder',
              scheduleId: simSession.id,
              tag: `sim-${simSession.id}-${Date.now()}`,
            });

            for (const sub of subscriptions) {
              try {
                await webpush.sendNotification(
                  { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                  simPayload,
                  { TTL: 300, urgency: 'high' }
                );
                summary.remindersSent++;
              } catch (err) {}
            }
          }
        }

    // Also dispatch to local mock cache if any local test subscriptions exist
    if (localSubscriptionsCache.size > 0 && summary.remindersSent === 0) {
      const nowLocal = getUserLocalTime(now, 'Asia/Kolkata');
      for (const [endpoint, sub] of Array.from(localSubscriptionsCache.entries())) {
        const testKey = `manual_cron_test_${nowLocal.dateStr}_${nowLocal.hours}_${nowLocal.minutes}`;
        if (!localNotificationLogs.has(testKey)) {
          localNotificationLogs.add(testKey);
          try {
            await webpush.sendNotification(
              { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
              JSON.stringify({
                title: '⚡ Cloud Scheduler Triggered',
                body: `Cloud reminder engine executed at ${now.toLocaleTimeString()}. All schedules are active.`,
                icon: '/icons/icon-192x192.png',
                badge: '/icons/badge-72x72.png',
                url: '/schedule',
              })
            );
            summary.remindersSent++;
          } catch (err: any) {
            if (err.statusCode === 410 || err.statusCode === 404) {
              localSubscriptionsCache.delete(endpoint);
              summary.expiredSubscriptionsRemoved++;
            }
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Cloud reminder scheduler executed successfully',
      summary,
    });
  } catch (err: any) {
    console.error('[Cron Reminders Engine Error]:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
