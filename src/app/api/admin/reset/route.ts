import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase/server';
import { userSyncCache } from '@/lib/pwa/syncStore';
import { localSubscriptionsCache } from '@/lib/pwa/subscriptionCache';

export async function POST(req: NextRequest) {
  try {
    // 1. Clear in-memory caches
    userSyncCache.clear();
    localSubscriptionsCache.clear();

    // 2. Clear Supabase tables using service role client
    const supabase = getServiceSupabase();
    if (supabase) {
      await Promise.all([
        supabase.from('daily_tasks').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('placement_profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('placement_roadmaps').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('routine_suggestions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('weekly_routine_reviews').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('session_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('study_sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('dsa_problems').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('notification_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('push_subscriptions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('user_notification_settings').delete().neq('user_id', '00000000-0000-0000-0000-000000000000'),
        supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      ]);
    }

    return NextResponse.json({
      success: true,
      message: 'SkillTrack database and server cache reset successfully.',
    });
  } catch (err: any) {
    console.error('[API /api/admin/reset Error]:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
