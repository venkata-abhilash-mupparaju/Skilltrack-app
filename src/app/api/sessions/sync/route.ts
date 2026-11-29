import { NextRequest, NextResponse } from 'next/server';
import { userSyncCache, SyncedUserData } from '@/lib/pwa/syncStore';
import { localSubscriptionsCache } from '@/lib/pwa/subscriptionCache';
import { getServiceSupabase } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      userId = 'guest-user',
      sessions = [],
      sessionLogs = [],
      dailyTasks = [],
      placementProfile = null,
      placementRoadmap = null,
      settings = {
        timezone: 'Asia/Kolkata',
        reminder_before_minutes: 10,
        reminder_at_start: true,
        reminder_missed: true,
        missed_threshold_minutes: 30,
        quiet_hours_enabled: false,
        quiet_hours_start: '22:00',
        quiet_hours_end: '07:00',
      },
      subscription,
      deviceName = 'Mobile Device',
    } = body;

    const syncData: SyncedUserData = {
      userId,
      sessions: Array.isArray(sessions) ? sessions : [],
      sessionLogs: Array.isArray(sessionLogs) ? sessionLogs : [],
      dailyTasks: Array.isArray(dailyTasks) ? dailyTasks : [],
      placementProfile,
      placementRoadmap,
      settings,
      subscription,
      lastSyncedAt: new Date().toISOString(),
    };

    // 1. Store in server-side memory store
    userSyncCache.set(userId, syncData);

    if (subscription?.endpoint && subscription?.keys?.p256dh && subscription?.keys?.auth) {
      localSubscriptionsCache.set(subscription.endpoint, {
        id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        device_name: deviceName,
        created_at: new Date().toISOString(),
        last_used_at: new Date().toISOString(),
      });
    }

    // 2. Best-effort database synchronization to Supabase
    const supabase = getServiceSupabase();
    if (supabase) {
      // Upsert notification settings
      supabase
        .from('user_notification_settings')
        .upsert(
          {
            user_id: userId,
            timezone: settings.timezone || 'Asia/Kolkata',
            reminder_before_minutes: settings.reminder_before_minutes ?? 10,
            reminder_at_start: settings.reminder_at_start ?? true,
            reminder_missed: settings.reminder_missed ?? true,
            missed_threshold_minutes: settings.missed_threshold_minutes ?? 30,
            quiet_hours_enabled: settings.quiet_hours_enabled ?? false,
            quiet_hours_start: settings.quiet_hours_start || '22:00',
            quiet_hours_end: settings.quiet_hours_end || '07:00',
          },
          { onConflict: 'user_id' }
        )
        .then();

      // Upsert push subscription
      if (subscription?.endpoint && subscription?.keys) {
        supabase
          .from('push_subscriptions')
          .upsert(
            {
              user_id: userId,
              endpoint: subscription.endpoint,
              p256dh: subscription.keys.p256dh,
              auth: subscription.keys.auth,
              device_name: deviceName,
              last_used_at: new Date().toISOString(),
            },
            { onConflict: 'endpoint' }
          )
          .then();
      }

      // Upsert session logs if provided
      if (Array.isArray(sessionLogs) && sessionLogs.length > 0) {
        for (const log of sessionLogs) {
          if (!log.session_id || !log.date) continue;
          supabase
            .from('session_logs')
            .upsert(
              {
                id: log.id,
                user_id: userId,
                session_id: log.session_id,
                date: log.date,
                status: log.status,
                problems_solved: log.problems_solved || 0,
                duration_minutes: log.duration_minutes || 0,
                completed_at: log.completed_at || null,
              },
              { onConflict: 'id' }
            )
            .then();
        }
      }

      // Upsert study sessions
      if (Array.isArray(sessions) && sessions.length > 0) {
        for (const s of sessions) {
          if (!s.title || !s.start_time || !s.end_time) continue;
          supabase
            .from('study_sessions')
            .upsert(
              {
                id: s.id,
                user_id: userId,
                title: s.title,
                category: s.category || 'DSA',
                start_time: s.start_time,
                end_time: s.end_time,
                days_of_week: Array.isArray(s.days_of_week) ? s.days_of_week : [0, 1, 2, 3, 4, 5, 6],
                is_active: s.is_active ?? true,
                notes: s.notes || null,
              },
              { onConflict: 'id' }
            )
            .then();
        }
      }

      // Upsert daily tasks if provided
      if (Array.isArray(dailyTasks) && dailyTasks.length > 0) {
        for (const t of dailyTasks) {
          if (!t.title || !t.id) continue;
          supabase
            .from('daily_tasks')
            .upsert(
              {
                id: t.id,
                user_id: userId,
                title: t.title,
                description: t.description || null,
                category: t.category || 'DSA',
                date: t.date || new Date().toISOString().split('T')[0],
                start_time: t.start_time || null,
                end_time: t.end_time || null,
                estimated_duration: t.estimated_duration ?? 60,
                priority: t.priority || 'Medium',
                status: t.status || 'not_started',
                actual_time_spent: t.actual_time_spent || 0,
                notes: t.notes || null,
                recurrence: t.recurrence || 'none',
                related_skill: t.related_skill || null,
                roadmap_milestone_id: t.roadmap_milestone_id || null,
                subtasks: t.subtasks || [],
                timer_active: t.timer_active ?? false,
                timer_started_at: t.timer_started_at || null,
                postponed_count: t.postponed_count || 0,
                completed_at: t.completed_at || null,
              },
              { onConflict: 'id' }
            )
            .then();
        }
      }

      // Upsert placement profile if provided
      if (placementProfile && placementProfile.id) {
        supabase
          .from('placement_profiles')
          .upsert(
            {
              id: placementProfile.id,
              user_id: userId,
              academic_year: placementProfile.academic_year || '3rd Year',
              current_semester: placementProfile.current_semester || 5,
              degree_branch: placementProfile.degree_branch || 'B.Tech CSE',
              expected_graduation_year: placementProfile.expected_graduation_year || 2026,
              placement_start_date: placementProfile.placement_start_date,
              target_role: placementProfile.target_role || 'Software Development Engineer',
              preferred_language: placementProfile.preferred_language || 'Java',
              dsa_proficiency: placementProfile.dsa_proficiency || 'Intermediate',
              development_proficiency: placementProfile.development_proficiency || 'Beginner',
              aptitude_proficiency: placementProfile.aptitude_proficiency || 'Beginner',
              interview_proficiency: placementProfile.interview_proficiency || 'Beginner',
              available_weekday_hours: placementProfile.available_weekday_hours ?? 3.0,
              available_weekend_hours: placementProfile.available_weekend_hours ?? 6.0,
              preferred_study_days: placementProfile.preferred_study_days || [0, 1, 2, 3, 4, 5, 6],
              target_companies: placementProfile.target_companies || [],
              target_compensation_range: placementProfile.target_compensation_range || null,
              internship_goal: placementProfile.internship_goal ?? false,
              placement_type: placementProfile.placement_type || 'Both',
            },
            { onConflict: 'id' }
          )
          .then();
      }

      // Upsert placement roadmap if provided
      if (placementRoadmap && placementRoadmap.id) {
        supabase
          .from('placement_roadmaps')
          .upsert(
            {
              id: placementRoadmap.id,
              user_id: userId,
              current_phase: placementRoadmap.current_phase || 1,
              phases: placementRoadmap.phases || [],
            },
            { onConflict: 'id' }
          )
          .then();
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Sessions and notification schedules synced with cloud reminder engine',
      cachedSessions: syncData.sessions.length,
      userId,
    });
  } catch (err: any) {
    console.error('[API /api/sessions/sync Error]:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId') || 'guest-user';
  const cached = userSyncCache.get(userId);
  return NextResponse.json({
    success: true,
    data: cached || null,
  });
}
