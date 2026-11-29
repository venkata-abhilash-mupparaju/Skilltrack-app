-- ==============================================================================
-- SkillTrack Complete Database Reset Script
-- ==============================================================================
-- WARNING: This script removes all user data, study sessions, daily tasks,
-- placement roadmaps, and notifications, while preserving table schemas and RLS.

-- 1. Truncate all application data tables
TRUNCATE TABLE public.daily_tasks CASCADE;
TRUNCATE TABLE public.placement_profiles CASCADE;
TRUNCATE TABLE public.placement_roadmaps CASCADE;
TRUNCATE TABLE public.routine_suggestions CASCADE;
TRUNCATE TABLE public.weekly_routine_reviews CASCADE;
TRUNCATE TABLE public.session_logs CASCADE;
TRUNCATE TABLE public.study_sessions CASCADE;
TRUNCATE TABLE public.dsa_problems CASCADE;
TRUNCATE TABLE public.notification_logs CASCADE;
TRUNCATE TABLE public.push_subscriptions CASCADE;
TRUNCATE TABLE public.user_notification_settings CASCADE;
TRUNCATE TABLE public.profiles CASCADE;

-- 2. Optional: If you want to also clear Supabase Auth users, run this in the Supabase SQL Editor:
-- DELETE FROM auth.users;

-- 3. Confirm clean state
SELECT 'SkillTrack database successfully reset' AS status;
