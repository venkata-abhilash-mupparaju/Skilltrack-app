'use client';

import { useState } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { UpcomingReminderCard } from '@/components/dashboard/UpcomingReminderCard';
import { ProgressOverviewCard } from '@/components/dashboard/ProgressOverviewCard';
import { TodayScheduleCard } from '@/components/dashboard/TodayScheduleCard';
import { QuickAddDsaModal } from '@/components/dashboard/QuickAddDsaModal';
import { PlannedVsActualCard } from '@/components/dashboard/PlannedVsActualCard';
import { DailyTasksSummaryCard } from '@/components/dashboard/DailyTasksSummaryCard';
import { TaskModal } from '@/components/tasks/TaskModal';
import { RescheduleModal } from '@/components/tasks/RescheduleModal';
import { useSkillTrackStore } from '@/lib/store';
import { DailyTask } from '@/types';
import Link from 'next/link';
import { Bell, Sparkles, Plus, ListTodo, Compass } from 'lucide-react';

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
        </div>
      </div>

      {/* Next Upcoming Reminder */}
      <UpcomingReminderCard sessions={sessions} settings={settings} />

      {/* Feature 1 & 2: Planned vs Actual Progress Comparison */}
      <PlannedVsActualCard tasks={dailyTasks} onStartTask={startTaskTimer} />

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
    </div>
  );
}
