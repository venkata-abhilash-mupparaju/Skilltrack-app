-- ==============================================================================
-- SkillTrack Database Migration: Daily Routine Intelligence & Placement Planner
-- ==============================================================================

-- 1. Daily Tasks Table
CREATE TABLE IF NOT EXISTS public.daily_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'DSA',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME,
  end_time TIME,
  estimated_duration INT NOT NULL DEFAULT 60, -- duration in minutes
  priority TEXT NOT NULL DEFAULT 'Medium',    -- 'Low', 'Medium', 'High', 'Urgent'
  status TEXT NOT NULL DEFAULT 'not_started', -- 'not_started', 'in_progress', 'completed', 'skipped'
  actual_time_spent INT NOT NULL DEFAULT 0,   -- duration in minutes
  notes TEXT,
  recurrence TEXT NOT NULL DEFAULT 'none',    -- 'none', 'daily', 'weekdays', 'weekends', 'weekly'
  related_skill TEXT,
  roadmap_milestone_id TEXT,
  subtasks JSONB NOT NULL DEFAULT '[]'::jsonb,
  timer_active BOOLEAN NOT NULL DEFAULT false,
  timer_started_at BIGINT,
  postponed_count INT NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_tasks_user_date ON public.daily_tasks(user_id, date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_status ON public.daily_tasks(status);

-- 2. Student Placement Profiles Table
CREATE TABLE IF NOT EXISTS public.placement_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  academic_year TEXT NOT NULL DEFAULT '3rd Year',
  current_semester INT NOT NULL DEFAULT 5,
  degree_branch TEXT NOT NULL DEFAULT 'B.Tech Computer Science',
  expected_graduation_year INT NOT NULL DEFAULT 2026,
  placement_start_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '6 months'),
  target_role TEXT NOT NULL DEFAULT 'Software Development Engineer',
  preferred_language TEXT NOT NULL DEFAULT 'Java',
  dsa_proficiency TEXT NOT NULL DEFAULT 'Intermediate',
  development_proficiency TEXT NOT NULL DEFAULT 'Beginner',
  aptitude_proficiency TEXT NOT NULL DEFAULT 'Beginner',
  interview_proficiency TEXT NOT NULL DEFAULT 'Beginner',
  available_weekday_hours NUMERIC(4, 2) NOT NULL DEFAULT 3.0,
  available_weekend_hours NUMERIC(4, 2) NOT NULL DEFAULT 6.0,
  preferred_study_days INT[] NOT NULL DEFAULT '{0,1,2,3,4,5,6}',
  target_companies TEXT[] NOT NULL DEFAULT '{}',
  target_compensation_range TEXT DEFAULT '10-20 LPA',
  internship_goal BOOLEAN NOT NULL DEFAULT false,
  placement_type TEXT NOT NULL DEFAULT 'Both',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_placement_profiles_user ON public.placement_profiles(user_id);

-- 3. Personalized Placement Roadmaps Table
CREATE TABLE IF NOT EXISTS public.placement_roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  current_phase INT NOT NULL DEFAULT 1,
  phases JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_placement_roadmaps_user ON public.placement_roadmaps(user_id);

-- 4. Routine Suggestions & Problem Detections Table
CREATE TABLE IF NOT EXISTS public.routine_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  issue_type TEXT NOT NULL,
  title TEXT NOT NULL,
  detected_issue TEXT NOT NULL,
  evidence TEXT NOT NULL,
  recommendation TEXT NOT NULL,
  action_type TEXT NOT NULL,
  action_payload JSONB,
  severity TEXT NOT NULL DEFAULT 'info',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_routine_suggestions_user ON public.routine_suggestions(user_id, status);

-- 5. Weekly Routine Reviews Table
CREATE TABLE IF NOT EXISTS public.weekly_routine_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  week_end DATE NOT NULL,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_user_weekly_review UNIQUE (user_id, week_start)
);

CREATE INDEX IF NOT EXISTS idx_weekly_reviews_user ON public.weekly_routine_reviews(user_id, week_start);

-- ==============================================================================
-- Row Level Security (RLS) Policies
-- ==============================================================================
ALTER TABLE public.daily_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.placement_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_routine_reviews ENABLE ROW LEVEL SECURITY;

-- Daily Tasks RLS
DROP POLICY IF EXISTS "Users can manage daily tasks" ON public.daily_tasks;
CREATE POLICY "Users can manage daily tasks" ON public.daily_tasks
  FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);

-- Placement Profiles RLS
DROP POLICY IF EXISTS "Users can manage placement profiles" ON public.placement_profiles;
CREATE POLICY "Users can manage placement profiles" ON public.placement_profiles
  FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);

-- Placement Roadmaps RLS
DROP POLICY IF EXISTS "Users can manage placement roadmaps" ON public.placement_roadmaps;
CREATE POLICY "Users can manage placement roadmaps" ON public.placement_roadmaps
  FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);

-- Routine Suggestions RLS
DROP POLICY IF EXISTS "Users can manage routine suggestions" ON public.routine_suggestions;
CREATE POLICY "Users can manage routine suggestions" ON public.routine_suggestions
  FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);

-- Weekly Routine Reviews RLS
DROP POLICY IF EXISTS "Users can manage weekly reviews" ON public.weekly_routine_reviews;
CREATE POLICY "Users can manage weekly reviews" ON public.weekly_routine_reviews
  FOR ALL USING (auth.uid() = user_id OR auth.uid() IS NULL);
