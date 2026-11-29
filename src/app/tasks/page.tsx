'use client';

import React, { useState, useMemo } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskModal } from '@/components/tasks/TaskModal';
import { RescheduleModal } from '@/components/tasks/RescheduleModal';
import { useSkillTrackStore } from '@/lib/store';
import { DailyTask, TaskCategory, TaskStatus } from '@/types';
import {
  Calendar,
  Plus,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Sparkles,
} from 'lucide-react';

const CATEGORIES: TaskCategory[] = [
  'DSA',
  'Development',
  'Programming',
  'Core Computer Science',
  'Aptitude',
  'College',
  'Placement Preparation',
  'Personal',
  'Other',
];

export default function DailyTasksPage() {
  const {
    user,
    profile,
    dynamicStreak,
    syncStatus,
    dailyTasks,
    addDailyTask,
    updateDailyTask,
    deleteDailyTask,
    toggleDailyTaskStatus,
    startTaskTimer,
    pauseTaskTimer,
    stopTaskTimer,
    rescheduleTask,
    toggleSubTask,
    addSubTask,
    deleteSubTask,
  } = useSkillTrackStore();

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus | 'overdue'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TaskCategory>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DailyTask | null>(null);
  const [reschedulingTask, setReschedulingTask] = useState<DailyTask | null>(null);

  // Navigate dates
  const handleShiftDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  // Overdue tasks: scheduled before today and not completed or skipped
  const overdueTasks = useMemo(() => {
    return dailyTasks.filter(
      (t) => t.date < todayStr && t.status !== 'completed' && t.status !== 'skipped'
    );
  }, [dailyTasks, todayStr]);

  // Tasks for the selected date
  const dateTasks = useMemo(() => {
    if (statusFilter === 'overdue') {
      return overdueTasks;
    }
    return dailyTasks.filter((t) => t.date === selectedDate);
  }, [dailyTasks, selectedDate, statusFilter, overdueTasks]);

  // Apply filters & sort chronologically
  const filteredTasks = useMemo(() => {
    let result = dateTasks;
    if (statusFilter !== 'all' && statusFilter !== 'overdue') {
      result = result.filter((t) => t.status === statusFilter);
    }
    if (categoryFilter !== 'all') {
      result = result.filter((t) => t.category === categoryFilter);
    }

    return [...result].sort((a, b) => {
      // Sort in-progress first, then start_time, then priority
      if (a.timer_active && !b.timer_active) return -1;
      if (!a.timer_active && b.timer_active) return 1;
      if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time);
      if (a.start_time && !b.start_time) return -1;
      if (!a.start_time && b.start_time) return 1;
      return 0;
    });
  }, [dateTasks, statusFilter, categoryFilter]);

  // Daily statistics
  const dayStats = useMemo(() => {
    const plannedCount = dateTasks.length;
    const completedCount = dateTasks.filter((t) => t.status === 'completed').length;
    const inProgressCount = dateTasks.filter((t) => t.status === 'in_progress' || t.timer_active).length;
    const plannedMins = dateTasks.reduce((acc, t) => acc + (t.estimated_duration || 0), 0);
    const actualMins = dateTasks.reduce((acc, t) => acc + (t.actual_time_spent || 0), 0);
    const completionPct = plannedCount > 0 ? Math.round((completedCount / plannedCount) * 100) : 0;

    return {
      plannedCount,
      completedCount,
      inProgressCount,
      plannedMins,
      actualMins,
      completionPct,
    };
  }, [dateTasks]);

  const isToday = selectedDate === todayStr;

  return (
    <div className="space-y-6 pb-20">
      {/* App Header */}
      <AppHeader
        currentStreak={dynamicStreak}
        syncStatus={syncStatus}
        user={user}
        profile={profile}
        onOpenAddTask={() => {
          setEditingTask(null);
          setIsModalOpen(true);
        }}
      />

      {/* Page Title & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Daily Tasks & Routine</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-300 border border-primary-500/30 font-medium">
              Intelligence
            </span>
          </h1>
          <p className="text-xs text-surface-400 mt-0.5">
            Plan realistic tasks, track actual duration with live timers, and prevent overplanning.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingTask(null);
            setIsModalOpen(true);
          }}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-primary-600/25 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Daily Task</span>
        </button>
      </div>

      {/* Overdue Alert Banner if any */}
      {overdueTasks.length > 0 && statusFilter !== 'overdue' && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              You have <strong>{overdueTasks.length} overdue task(s)</strong> from previous days.
            </span>
          </div>
          <button
            onClick={() => setStatusFilter('overdue')}
            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold text-[11px] whitespace-nowrap"
          >
            Review Overdue
          </button>
        </div>
      )}

      {/* Date Navigation Bar */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-surface-900 border border-surface-800">
        <button
          onClick={() => handleShiftDate(-1)}
          className="p-1.5 rounded-xl hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
          title="Previous day"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-surface-950 border border-surface-700 text-white text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-primary-500"
          />
          {!isToday && (
            <button
              onClick={() => setSelectedDate(todayStr)}
              className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-primary-600/20 text-primary-300 border border-primary-500/30 hover:bg-primary-600/30"
            >
              Today
            </button>
          )}
        </div>

        <button
          onClick={() => handleShiftDate(1)}
          className="p-1.5 rounded-xl hover:bg-surface-800 text-surface-400 hover:text-white transition-colors"
          title="Next day"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Daily Progress & Planned vs Actual Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-surface-900/90 border border-surface-800">
          <span className="text-[11px] text-surface-400 block mb-1">Tasks Completed</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-white">{dayStats.completedCount}</span>
            <span className="text-xs text-surface-400">/ {dayStats.plannedCount}</span>
          </div>
          <div className="w-full bg-surface-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${dayStats.completionPct}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-surface-900/90 border border-surface-800">
          <span className="text-[11px] text-surface-400 block mb-1">Completion Rate</span>
          <span className="text-xl font-bold text-emerald-400">{dayStats.completionPct}%</span>
          <span className="text-[10px] text-surface-500 block mt-1">
            {dayStats.inProgressCount > 0 ? `${dayStats.inProgressCount} in progress` : 'Based on real logs'}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-surface-900/90 border border-surface-800">
          <span className="text-[11px] text-surface-400 block mb-1">Planned Study Time</span>
          <span className="text-xl font-bold text-cyan-400">
            {Math.floor(dayStats.plannedMins / 60)}h {dayStats.plannedMins % 60}m
          </span>
          <span className="text-[10px] text-surface-500 block mt-1">Scheduled workload</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-surface-900/90 border border-surface-800">
          <span className="text-[11px] text-surface-400 block mb-1">Actual Time Logged</span>
          <span className="text-xl font-bold text-indigo-400">
            {Math.floor(dayStats.actualMins / 60)}h {dayStats.actualMins % 60}m
          </span>
          <span className="text-[10px] text-surface-500 block mt-1">Stopwatch & records</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col gap-2">
        {/* Status Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-surface-900 text-surface-300 hover:text-white border border-surface-800'
            }`}
          >
            All Tasks ({dateTasks.length})
          </button>
          <button
            onClick={() => setStatusFilter('in_progress')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'in_progress'
                ? 'bg-amber-600 text-white'
                : 'bg-surface-900 text-surface-300 hover:text-white border border-surface-800'
            }`}
          >
            In Progress ({dateTasks.filter((t) => t.status === 'in_progress' || t.timer_active).length})
          </button>
          <button
            onClick={() => setStatusFilter('not_started')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'not_started'
                ? 'bg-blue-600 text-white'
                : 'bg-surface-900 text-surface-300 hover:text-white border border-surface-800'
            }`}
          >
            Pending ({dateTasks.filter((t) => t.status === 'not_started').length})
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap ${
              statusFilter === 'completed'
                ? 'bg-emerald-600 text-white'
                : 'bg-surface-900 text-surface-300 hover:text-white border border-surface-800'
            }`}
          >
            Completed ({dateTasks.filter((t) => t.status === 'completed').length})
          </button>
          {overdueTasks.length > 0 && (
            <button
              onClick={() => setStatusFilter('overdue')}
              className={`px-3 py-1.5 rounded-xl font-medium transition-colors whitespace-nowrap flex items-center gap-1 ${
                statusFilter === 'overdue'
                  ? 'bg-rose-600 text-white'
                  : 'bg-surface-900 text-rose-400 hover:text-rose-300 border border-rose-500/30'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Overdue ({overdueTasks.length})</span>
            </button>
          )}
        </div>

        {/* Category Filters Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px]">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-surface-700 text-white font-semibold'
                : 'bg-surface-900/60 text-surface-400 hover:text-surface-200'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-primary-600/30 border border-primary-500/40 text-primary-300 font-semibold'
                  : 'bg-surface-900/60 text-surface-400 hover:text-surface-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-surface-900/50 border border-surface-800/80">
            <Sparkles className="w-8 h-8 text-surface-500 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-white">No tasks found</h3>
            <p className="text-xs text-surface-400 max-w-sm mx-auto mt-1">
              {statusFilter === 'overdue'
                ? 'Awesome! You have zero overdue tasks.'
                : 'No tasks scheduled for this day and filter. Add a new task to stay organized!'}
            </p>
            <button
              onClick={() => {
                setEditingTask(null);
                setIsModalOpen(true);
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Task for Today</span>
            </button>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleStatus={toggleDailyTaskStatus}
              onStartTimer={startTaskTimer}
              onPauseTimer={pauseTaskTimer}
              onStopTimer={stopTaskTimer}
              onEdit={(t) => {
                setEditingTask(t);
                setIsModalOpen(true);
              }}
              onDelete={deleteDailyTask}
              onReschedule={(t) => setReschedulingTask(t)}
              onToggleSubTask={toggleSubTask}
              onAddSubTask={addSubTask}
              onDeleteSubTask={deleteSubTask}
            />
          ))
        )}
      </div>

      {/* Task Creation & Edit Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(data) => {
          if (editingTask) {
            updateDailyTask(editingTask.id, data);
          } else {
            addDailyTask(data);
          }
        }}
        initialTask={editingTask}
        defaultDate={selectedDate}
      />

      {/* Reschedule Modal */}
      <RescheduleModal
        isOpen={Boolean(reschedulingTask)}
        onClose={() => setReschedulingTask(null)}
        task={reschedulingTask}
        onReschedule={rescheduleTask}
      />
    </div>
  );
}
