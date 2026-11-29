'use client';

import React, { useState } from 'react';
import { DailyTask, TaskStatus } from '@/types';
import {
  ListTodo,
  Plus,
  Play,
  Pause,
  Square,
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import Link from 'next/link';

interface DailyTasksSummaryCardProps {
  tasks: DailyTask[];
  onToggleStatus: (id: string, newStatus?: TaskStatus) => void;
  onStartTimer: (id: string) => void;
  onPauseTimer: (id: string) => void;
  onStopTimer: (id: string) => void;
  onOpenAddTask: () => void;
  onRescheduleTask: (task: DailyTask) => void;
}

export function DailyTasksSummaryCard({
  tasks,
  onToggleStatus,
  onStartTimer,
  onPauseTimer,
  onStopTimer,
  onOpenAddTask,
  onRescheduleTask,
}: DailyTasksSummaryCardProps) {
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);

  // Chronological sort
  const sortedTasks = [...todayTasks].sort((a, b) => {
    if (a.timer_active && !b.timer_active) return -1;
    if (!a.timer_active && b.timer_active) return 1;
    if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
    if (a.status !== 'in_progress' && b.status === 'in_progress') return 1;
    if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time);
    return 0;
  });

  return (
    <div className="rounded-3xl bg-surface-900 border border-surface-800 p-5 sm:p-6 shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
            <ListTodo className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Today's Action Tasks
            </h2>
            <p className="text-[11px] text-surface-400">
              {todayTasks.length} task(s) planned for today
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAddTask}
            className="px-2.5 py-1.5 rounded-xl bg-primary-600/20 hover:bg-primary-600/30 border border-primary-500/30 text-primary-300 text-xs font-semibold flex items-center gap-1 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
          <Link
            href="/tasks"
            className="text-xs font-semibold text-surface-400 hover:text-white flex items-center gap-1 transition-colors px-2 py-1.5"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {sortedTasks.length === 0 ? (
        <div className="p-6 text-center rounded-2xl bg-surface-950/50 border border-surface-800/60">
          <p className="text-xs text-surface-400">No daily tasks scheduled for today yet.</p>
          <button
            onClick={onOpenAddTask}
            className="mt-3 px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold inline-flex items-center gap-1 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Today's First Task</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {sortedTasks.slice(0, 5).map((task) => {
            const isDone = task.status === 'completed';
            const isActive = task.timer_active || task.status === 'in_progress';

            return (
              <div
                key={task.id}
                className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isDone
                    ? 'bg-surface-950/40 border-surface-800/40 opacity-70'
                    : isActive
                    ? 'bg-surface-950 border-primary-500/40 shadow-sm'
                    : 'bg-surface-950 border-surface-800 hover:border-surface-700'
                }`}
              >
                {/* 1-tap Status Checkbox */}
                <button
                  onClick={() => onToggleStatus(task.id)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : 'border border-surface-600 text-surface-400 hover:border-primary-400'
                  }`}
                  title={isDone ? 'Mark not started' : 'Mark completed'}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-white" />
                  ) : (
                    <Circle className="w-4 h-4" />
                  )}
                </button>

                {/* Title & Metadata */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[10px] font-semibold text-primary-400">
                      {task.category}
                    </span>
                    {task.start_time && (
                      <span className="text-[10px] text-surface-400">
                        • {task.start_time}
                      </span>
                    )}
                    <span className="text-[10px] text-surface-400">
                      • {task.estimated_duration}m
                    </span>
                    {task.actual_time_spent > 0 && (
                      <span className="text-[10px] text-emerald-400 font-semibold">
                        • Logged: {task.actual_time_spent}m
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs sm:text-sm font-semibold truncate ${
                      isDone ? 'line-through text-surface-400' : 'text-white'
                    }`}
                  >
                    {task.title}
                  </p>
                </div>

                {/* Stopwatch & Reschedule buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {!isDone && (
                    <>
                      {task.timer_active ? (
                        <button
                          onClick={() => onPauseTimer(task.id)}
                          className="p-1.5 rounded-lg text-amber-400 hover:bg-surface-800 transition-colors"
                          title="Pause Timer"
                        >
                          <Pause className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => onStartTimer(task.id)}
                          className="p-1.5 rounded-lg text-primary-400 hover:bg-surface-800 transition-colors"
                          title="Start Timer"
                        >
                          <Play className="w-4 h-4 fill-current" />
                        </button>
                      )}
                    </>
                  )}
                  <button
                    onClick={() => onRescheduleTask(task)}
                    className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
                    title="Reschedule"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          {sortedTasks.length > 5 && (
            <div className="pt-2 text-center">
              <Link
                href="/tasks"
                className="text-xs font-semibold text-primary-400 hover:text-primary-300"
              >
                + {sortedTasks.length - 5} more tasks on Daily Tasks page →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
