export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  avatar_url?: string | null;
  bio?: string;
  target_hours_per_week?: number;
  timezone: string;
  current_streak: number;
  longest_streak: number;
  total_sessions_completed: number;
  isGuest?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type UserProfile = Profile;

export type SessionCategory = 'DSA' | 'Web Dev' | 'Core CS' | 'Aptitude' | 'Revision' | 'Other';

export interface StudySession {
  id: string;
  user_id: string;
  title: string;
  category: SessionCategory;
  start_time: string; // 'HH:MM:SS' or 'HH:MM'
  end_time: string;   // 'HH:MM:SS' or 'HH:MM'
  days_of_week: number[]; // 0=Sunday, 1=Monday... 6=Saturday
  is_active: boolean;
  notes?: string | null;
  created_at?: string;
  // Computed for today
  is_today?: boolean;
  status_today?: 'pending' | 'completed' | 'in_progress' | 'missed';
}

export interface SessionLog {
  id: string;
  user_id: string;
  session_id: string;
  date: string; // 'YYYY-MM-DD'
  status: 'completed' | 'in_progress' | 'missed' | 'skipped';
  problems_solved: number;
  duration_minutes: number;
  notes?: string | null;
  completed_at: string;
}

export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';
export type DsaPlatform = 'LeetCode' | 'Codeforces' | 'GeeksforGeeks' | 'HackerRank' | 'Other';

export interface DsaProblem {
  id: string;
  user_id: string;
  title: string;
  difficulty: DsaDifficulty;
  platform: DsaPlatform;
  problem_url?: string | null;
  tags: string[];
  status: 'Solved' | 'Attempted' | 'Revisiting';
  notes?: string | null;
  solved_at: string; // 'YYYY-MM-DD'
  created_at?: string;
}

export interface UserNotificationSettings {
  user_id: string;
  enabled: boolean;
  timezone: string;
  reminder_before_minutes: number; // 5, 10, 15, 30
  reminder_at_start: boolean;
  reminder_missed: boolean;
  missed_threshold_minutes: number; // 15, 30, 45, 60
  daily_summary: boolean;
  daily_summary_time: string; // '21:00:00'
  revision_reminders: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string; // '22:00:00'
  quiet_hours_end: string;   // '07:00:00'
  category_preferences: Record<string, boolean>;
  updated_at?: string;
}

export interface PushSubscriptionItem {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  device_name: string;
  user_agent?: string | null;
  created_at: string;
  last_used_at: string;
}

export interface NotificationLog {
  id: string;
  user_id: string;
  session_id?: string | null;
  notification_type: 'before_session' | 'session_start' | 'missed_session' | 'daily_summary' | 'revision' | 'test';
  scheduled_for: string;
  idempotency_key: string;
  title: string;
  body: string;
  delivery_status: 'sent' | 'failed' | 'suppressed_quiet_hours';
  error_message?: string | null;
  sent_at: string;
}

// ==============================================================================
// Daily Task Tracking & Routine Intelligence Types
// ==============================================================================

export type TaskCategory =
  | 'DSA'
  | 'Development'
  | 'Programming'
  | 'Core Computer Science'
  | 'Aptitude'
  | 'College'
  | 'Placement Preparation'
  | 'Personal'
  | 'Other';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';

export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekends' | 'weekly';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface DailyTask {
  id: string;
  user_id: string;
  title: string;
  description?: string | null;
  category: TaskCategory;
  date: string; // 'YYYY-MM-DD'
  start_time?: string | null; // 'HH:MM'
  end_time?: string | null;   // 'HH:MM'
  estimated_duration: number; // in minutes
  priority: TaskPriority;
  status: TaskStatus;
  actual_time_spent: number;  // in minutes
  notes?: string | null;
  recurrence: TaskRecurrence;
  related_skill?: string | null;
  roadmap_milestone_id?: string | null;
  subtasks?: SubTask[];
  timer_active?: boolean;
  timer_started_at?: number | null; // ms timestamp
  postponed_count?: number;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface DailyProgressSummary {
  date: string;
  planned_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  skipped_tasks: number;
  overdue_tasks: number;
  planned_minutes: number;
  actual_minutes: number;
  completion_percentage: number;
  postponed_tasks: number;
}

export type RoutineIssueType =
  | 'overplanning'
  | 'repeatedly_missed'
  | 'schedule_conflict'
  | 'poor_time_estimation'
  | 'inconsistent_learning'
  | 'unbalanced_learning'
  | 'lack_of_revision';

export interface RoutineSuggestion {
  id: string;
  issue_type: RoutineIssueType;
  title: string;
  detected_issue: string;
  evidence: string;
  recommendation: string;
  action_type: 'reduce_target' | 'reschedule' | 'add_buffer' | 'split_task' | 'add_revision' | 'rebalance';
  action_payload?: any;
  severity: 'info' | 'warning' | 'critical';
  status: 'pending' | 'accepted' | 'dismissed' | 'not_useful';
  created_at: string;
}

export interface WeeklyRoutineReviewData {
  week_start: string;
  week_end: string;
  total_tasks_planned: number;
  total_tasks_completed: number;
  completion_percentage: number;
  planned_study_hours: number;
  actual_study_hours: number;
  most_productive_days: string[];
  least_productive_days: string[];
  frequently_postponed_tasks: { title: string; count: number }[];
  most_studied_skills: { skill: string; hours: number }[];
  neglected_skills: string[];
  weekly_goal_progress: number;
  summary: string;
  has_sufficient_data: boolean;
}

// ==============================================================================
// Personalized Placement Planner Types
// ==============================================================================

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Graduate';

export type TargetRole =
  | 'Software Development Engineer'
  | 'Full Stack Developer'
  | 'Backend Developer'
  | 'Frontend Developer'
  | 'Data Analyst'
  | 'Machine Learning Engineer';

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ReadinessLevel =
  | 'Foundation Building'
  | 'Developing'
  | 'Needs Focused Preparation'
  | 'Strong Preparation Progress';

export interface PlacementProfile {
  id: string;
  user_id: string;
  academic_year: AcademicYear;
  current_semester: number; // 1 to 8
  degree_branch: string; // e.g. 'B.Tech CSE'
  expected_graduation_year: number; // e.g. 2027
  placement_start_date: string; // 'YYYY-MM-DD'
  target_role: TargetRole;
  preferred_language: string; // 'C++', 'Java', 'Python', 'JavaScript/TypeScript', 'Go'
  dsa_proficiency: ProficiencyLevel;
  development_proficiency: ProficiencyLevel;
  aptitude_proficiency: ProficiencyLevel;
  interview_proficiency: ProficiencyLevel;
  available_weekday_hours: number; // e.g. 2.5
  available_weekend_hours: number; // e.g. 6.0
  preferred_study_days: number[]; // [0,1,2,3,4,5,6]
  target_companies?: string[];
  target_compensation_range?: string; // e.g. '12-24 LPA'
  internship_goal: boolean;
  placement_type: 'Campus' | 'Off-Campus' | 'Both';
  created_at?: string;
  updated_at?: string;
}

export interface PlacementRoadmapMilestone {
  id: string;
  phase_number: number;
  title: string;
  category: TaskCategory;
  description: string;
  target_metric: string;
  estimated_weeks: number;
  status: 'not_started' | 'in_progress' | 'completed';
  completed_at?: string | null;
}

export interface PlacementPhase {
  phase_number: number;
  title: string;
  description: string;
  duration_weeks: number;
  milestones: PlacementRoadmapMilestone[];
}

export interface PlacementRoadmap {
  id: string;
  user_id: string;
  current_phase: number;
  phases: PlacementPhase[];
  created_at?: string;
  updated_at?: string;
}

export interface SkillGapItem {
  skill: string;
  category: string;
  importance: 'High' | 'Medium' | 'Critical';
  current_status: string;
  required_status: string;
  explanation: string;
  recommended_action: string;
}

export interface PlacementReadinessAssessment {
  overall_level: ReadinessLevel;
  months_remaining: number;
  days_remaining: number;
  programming_score: number; // 0-100
  dsa_score: number;         // 0-100
  core_cs_score: number;     // 0-100
  development_score: number; // 0-100
  aptitude_score: number;    // 0-100
  interview_score: number;   // 0-100
  skill_gaps: SkillGapItem[];
  explanation: string;
}

export interface WeeklyStudyPlan {
  id: string;
  user_id: string;
  week_start: string;
  week_end: string;
  phase_number: number;
  dsa_target_problems: number;
  development_target_hours: number;
  core_cs_topics: string[];
  aptitude_targets: string[];
  revision_targets: string[];
  project_milestones: string[];
  placement_goals: string[];
  is_accepted: boolean;
  created_at?: string;
}
