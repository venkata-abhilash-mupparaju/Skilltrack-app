'use client';

import { useState, useMemo } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { UpcomingReminderCard } from '@/components/dashboard/UpcomingReminderCard';
import { ProgressOverviewCard } from '@/components/dashboard/ProgressOverviewCard';
import { TodayScheduleCard } from '@/components/dashboard/TodayScheduleCard';
import { QuickAddDsaModal } from '@/components/dashboard/QuickAddDsaModal';
import { PlannedVsActualCard } from '@/components/dashboard/PlannedVsActualCard';
import { DailyTasksSummaryCard } from '@/components/dashboard/DailyTasksSummaryCard';
import { RoutineImprovementCard } from '@/components/dashboard/RoutineImprovementCard';
import { TaskModal } from '@/components/tasks/TaskModal';
import { RescheduleModal } from '@/components/tasks/RescheduleModal';
import { useSkillTrackStore } from '@/lib/store';
import { analyzeDailyRoutine } from '@/lib/routineIntelligence';
import { DailyTask } from '@/types';
import Link from 'next/link';
import { Bell, Sparkles, Plus, ListTodo, Compass, Lock, LogIn, UserPlus, Settings } from 'lucide-react';

export default function DashboardPage() {
  const {
    user,
    profile,
    dynamicStreak,
    sessions,
    dsaProblems,
    sessionLogs,
    dailyTasks,
    settings,
    todaySessions,
    completedTodayCount,
    syncStatus,
    placementProfile,
    routineSuggestions,
    setRoutineSuggestions,
    updateSuggestionStatus,
    toggleSessionCompletion,
    toggleSessionStarted,
    addSession,
    addDsaProblem,
    addDailyTask,
    toggleDailyTaskStatus,
    startTaskTimer,
    pauseTaskTimer,
    stopTaskTimer,
    rescheduleTask,
  } = useSkillTrackStore();

  const [isQuickDsaOpen, setIsQuickDsaOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [reschedulingTask, setReschedulingTask] = useState<DailyTask | null>(null);

  // Compute routine intelligence suggestions dynamically from real tracking records
  const generatedSuggestions = useMemo(() => {
    return analyzeDailyRoutine({
      dailyTasks,
      sessions,
      sessionLogs,
      dsaProblems,
      placementProfile,
    });
  }, [dailyTasks, sessions, sessionLogs, dsaProblems, placementProfile]);

  const activeSuggestions = routineSuggestions.length > 0 ? routineSuggestions : generatedSuggestions;

  const handleAcceptSuggestion = (id: string, actionType: string, payload?: any) => {
    updateSuggestionStatus(id, 'accepted');

    if (actionType === 'add_revision') {
      addDailyTask({
        title: 'Spaced Repetition: DSA Revision Sprint',
        description: 'Re-solve 2 previously completed DSA problems to strengthen memory retention.',
        category: 'DSA',
        date: new Date().toISOString().split('T')[0],
        estimated_duration: 45,
        priority: 'High',
        status: 'not_started',
        actual_time_spent: 0,
        recurrence: 'none',
        related_skill: 'Revision',
        subtasks: [
          { id: '1', title: 'Pick 2 problems solved > 2 weeks ago', completed: false },
          { id: '2', title: 'Solve independently on LeetCode without peeking', completed: false },
        ],
      });
    } else if (actionType === 'rebalance' && payload?.recommendedCategory) {
      addDailyTask({
        title: `Placement Prep: ${payload.recommendedCategory} Study Block`,
        description: `Balance your preparation by dedicating time to ${payload.recommendedCategory}.`,
        category: payload.recommendedCategory,
        date: new Date().toISOString().split('T')[0],
        estimated_duration: 60,
        priority: 'High',
        status: 'not_started',
        actual_time_spent: 0,
        recurrence: 'none',
        subtasks: [],
      });
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header with dynamic user profile & streak */}
      <AppHeader
        currentStreak={dynamicStreak}
        syncStatus={syncStatus}
        user={user}
        profile={profile}
        onOpenAddTask={() => setIsTaskModalOpen(true)}
      />

      {/* Guest / Login Prompt Banner when user is unauthenticated */}
      {!user && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-primary-950/80 via-surface-900 to-indigo-950/80 border border-primary-500/40 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-primary-600/30 text-primary-400 border border-primary-500/30 flex items-center justify-center shrink-0 mt-0.5 shadow-md">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Please Log In or Create an Account
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Guest Mode Active
                </span>
              </div>
              <p className="text-xs text-surface-300 mt-1 max-w-2xl leading-relaxed">
                Log in to sync your study routine, tasks, routine intelligence diagnostics, and placement roadmap securely with Supabase Cloud and enable background mobile push notifications.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-primary-600/30 transition-all"
            >
              <LogIn className="w-4 h-4" />
              <span>Log In</span>
            </Link>
            <Link
              href="/login?mode=signup"
              className="px-4 py-2 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-surface-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      )}

      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {profile?.full_name ? `Welcome back, ${profile.full_name}` : 'Study Dashboard'}
          </h1>
          <p className="text-xs text-surface-400 mt-0.5">
            Routine Intelligence & Placement Planner Assistant
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsTaskModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
          <button
            onClick={() => setIsQuickDsaOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-surface-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Log DSA</span>
          </button>
          <Link
            href="/placement"
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Roadmap</span>
          </Link>
          <Link
            href="/settings"
            className="px-3.5 py-1.5 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-surface-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            title="Application Settings & Database Reset"
          >
            <Settings className="w-3.5 h-3.5 text-surface-400" />
            <span>Settings</span>
          </Link>
        </div>
      </div>

      {/* Next Upcoming Reminder */}
      <UpcomingReminderCard sessions={sessions} settings={settings} />

      {/* Feature 1 & 2: Planned vs Actual Progress Comparison */}
      <PlannedVsActualCard tasks={dailyTasks} onStartTask={startTaskTimer} />

      {/* Feature 2: Prominent Routine Improvement Suggestions */}
      <RoutineImprovementCard
        suggestions={activeSuggestions}
        onAcceptSuggestion={handleAcceptSuggestion}
        onDismissSuggestion={(id) => updateSuggestionStatus(id, 'dismissed')}
        onMarkNotUseful={(id) => updateSuggestionStatus(id, 'not_useful')}
        todayTasksCount={dailyTasks.filter((t) => t.date === new Date().toISOString().split('T')[0]).length}
        hasPlacementProfile={Boolean(placementProfile)}
        onOpenAddTask={() => setIsTaskModalOpen(true)}
      />

      {/* Feature 1: Today's Action Tasks with Stopwatches */}
      <DailyTasksSummaryCard
        tasks={dailyTasks}
        onToggleStatus={toggleDailyTaskStatus}
        onStartTimer={startTaskTimer}
        onPauseTimer={pauseTaskTimer}
        onStopTimer={stopTaskTimer}
        onOpenAddTask={() => setIsTaskModalOpen(true)}
        onRescheduleTask={(task) => setReschedulingTask(task)}
      />

      {/* Progress & Habit Metrics */}
      <ProgressOverviewCard
        completedCount={completedTodayCount}
        totalToday={todaySessions.length}
        dsaProblems={dsaProblems}
        currentStreak={dynamicStreak}
        onOpenQuickDsa={() => setIsQuickDsaOpen(true)}
      />

      {/* Today's Schedule Timeline & Study Sessions */}
      <TodayScheduleCard
        sessions={todaySessions}
        sessionLogs={sessionLogs}
        onToggleComplete={toggleSessionCompletion}
        onToggleStarted={toggleSessionStarted}
        onAddSession={addSession}
      />

      {/* Quick Add DSA Modal */}
      <QuickAddDsaModal
        isOpen={isQuickDsaOpen}
        onClose={() => setIsQuickDsaOpen(false)}
        onAddProblem={addDsaProblem}
      />

      {/* Quick Task Modal */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={(data) => addDailyTask(data)}
      />

      {/* Quick Reschedule Modal */}
      <RescheduleModal
        isOpen={Boolean(reschedulingTask)}
        onClose={() => setReschedulingTask(null)}
        task={reschedulingTask}
        onReschedule={rescheduleTask}
      />

      {/* Dashboard Quick Navigation Footer */}
      <div className="pt-6 pb-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-surface-400 border-t border-surface-800/60">
        <span className="font-medium text-surface-500">SkillTrack v2.0.0</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href="/settings"
            className="hover:text-white flex items-center gap-1.5 text-primary-300 hover:text-primary-200 transition-colors font-semibold"
          >
            <Settings className="w-3.5 h-3.5 text-primary-400" />
            <span>Settings & Database Reset</span>
          </Link>
          <Link href="/routine/review" className="hover:text-white transition-colors">
            Routine Review
          </Link>
          <Link href="/placement" className="hover:text-white transition-colors">
            Placement Planner
          </Link>
          <Link href="/settings/notifications" className="hover:text-white transition-colors">
            Notification Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
