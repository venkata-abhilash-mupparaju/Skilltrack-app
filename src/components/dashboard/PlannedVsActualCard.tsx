'use client';

import React from 'react';
import { DailyTask } from '@/types';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ArrowRight,
  Play,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';

interface PlannedVsActualCardProps {
  tasks: DailyTask[];
  onStartTask?: (id: string) => void;
}

export function PlannedVsActualCard({ tasks, onStartTask }: PlannedVsActualCardProps) {
  const todayStr = new Date().toISOString().split('T')[0];
  const nowTime = new Date().toTimeString().substring(0, 5);

  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const totalPlannedCount = todayTasks.length;
  const completedCount = todayTasks.filter((t) => t.status === 'completed').length;
  const inProgressCount = todayTasks.filter((t) => t.status === 'in_progress' || t.timer_active).length;
  const pendingCount = todayTasks.filter((t) => t.status === 'not_started').length;
  const skippedCount = todayTasks.filter((t) => t.status === 'skipped').length;
  const postponedTotal = todayTasks.reduce((acc, t) => acc + (t.postponed_count || 0), 0);

  const plannedMinutes = todayTasks.reduce((sum, t) => sum + (t.estimated_duration || 0), 0);
  const actualMinutes = todayTasks.reduce((sum, t) => sum + (t.actual_time_spent || 0), 0);

  const plannedHours = (plannedMinutes / 60).toFixed(1);
  const actualHours = (actualMinutes / 60).toFixed(1);

  const completionPct = totalPlannedCount > 0 ? Math.round((completedCount / totalPlannedCount) * 100) : 0;
  const hoursPct = plannedMinutes > 0 ? Math.min(100, Math.round((actualMinutes / plannedMinutes) * 100)) : 0;

  // Next upcoming or active task
  const activeTask = todayTasks.find((t) => t.timer_active || t.status === 'in_progress');
  const upcomingTask =
    activeTask ||
    todayTasks
      .filter((t) => t.status === 'not_started')
      .sort((a, b) => (a.start_time || '99:99').localeCompare(b.start_time || '99:99'))[0];

  const remainingTasksCount = totalPlannedCount - completedCount - skippedCount;

  return (
    <div className="rounded-3xl bg-gradient-to-br from-surface-900 to-surface-950 border border-surface-800 p-5 sm:p-6 shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary-500/20 text-primary-400 flex items-center justify-center border border-primary-500/30">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Planned vs Actual Progress
            </h2>
            <p className="text-[11px] text-surface-400">Real-time daily consistency & duration analysis</p>
          </div>
        </div>

        <Link
          href="/tasks"
          className="text-xs font-semibold text-primary-400 hover:text-primary-300 flex items-center gap-1 transition-colors"
        >
          <span>All Tasks</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Main Comparative Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {/* Study Hours Card */}
        <div className="p-3.5 rounded-2xl bg-surface-950/70 border border-surface-800/80">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Study Hours</span>
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-cyan-400">{actualHours}h</span>
            <span className="text-xs text-surface-400 font-medium">/ {plannedHours}h</span>
          </div>
          <div className="w-full bg-surface-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                actualMinutes >= plannedMinutes ? 'bg-emerald-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${hoursPct}%` }}
            />
          </div>
        </div>

        {/* Task Completion Card */}
        <div className="p-3.5 rounded-2xl bg-surface-950/70 border border-surface-800/80">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Tasks Done</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-white">{completedCount}</span>
            <span className="text-xs text-surface-400 font-medium">/ {totalPlannedCount}</span>
          </div>
          <div className="w-full bg-surface-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        {/* Completion % */}
        <div className="p-3.5 rounded-2xl bg-surface-950/70 border border-surface-800/80">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Completion Rate</span>
            <Flame className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-extrabold text-amber-400">{completionPct}%</div>
          <p className="text-[10px] text-surface-400 mt-1">
            {remainingTasksCount > 0 ? `${remainingTasksCount} tasks remaining` : 'All tasks cleared!'}
          </p>
        </div>

        {/* Postponed / Variance */}
        <div className="p-3.5 rounded-2xl bg-surface-950/70 border border-surface-800/80">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Postponed / Missed</span>
            <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-extrabold text-rose-400">
            {postponedTotal + skippedCount}
          </div>
          <p className="text-[10px] text-surface-400 mt-1">
            {postponedTotal > 0 ? `${postponedTotal} rescheduled` : 'On track with routine'}
          </p>
        </div>
      </div>

      {/* Upcoming / Active Task Highlight */}
      {upcomingTask && (
        <div className="p-3.5 rounded-2xl bg-primary-600/10 border border-primary-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary-300">
                {activeTask ? '⚡ In Progress Now' : '⏰ Upcoming Next'}
              </span>
              {upcomingTask.start_time && (
                <span className="text-[11px] text-surface-300">@ {upcomingTask.start_time}</span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              {upcomingTask.title}
            </p>
            <p className="text-[11px] text-surface-400 mt-0.5">
              Category: {upcomingTask.category} • Est: {upcomingTask.estimated_duration}m • Priority: {upcomingTask.priority}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onStartTask && !activeTask && (
              <button
                onClick={() => onStartTask(upcomingTask.id)}
                className="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Stopwatch</span>
              </button>
            )}
            <Link
              href="/tasks"
              className="px-3 py-1.5 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-200 text-xs font-semibold transition-colors"
            >
              View in Tasks
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
