'use client';

import React, { useState, useEffect } from 'react';
import {
  DailyTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  SubTask,
} from '@/types';
import {
  CheckCircle2,
  Circle,
  Play,
  Pause,
  Square,
  Clock,
  Calendar,
  AlertTriangle,
  MoreVertical,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Edit2,
  Repeat,
  Tag,
  Flame,
} from 'lucide-react';

interface TaskCardProps {
  task: DailyTask;
  onToggleStatus: (id: string, newStatus?: TaskStatus) => void;
  onStartTimer: (id: string) => void;
  onPauseTimer: (id: string) => void;
  onStopTimer: (id: string) => void;
  onEdit: (task: DailyTask) => void;
  onDelete: (id: string) => void;
  onReschedule: (task: DailyTask) => void;
  onToggleSubTask: (taskId: string, subtaskId: string) => void;
  onAddSubTask: (taskId: string, title: string) => void;
  onDeleteSubTask: (taskId: string, subtaskId: string) => void;
}

const CATEGORY_STYLES: Record<TaskCategory, { bg: string; text: string; border: string }> = {
  DSA: { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  Development: { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  Programming: { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  'Core Computer Science': { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30' },
  Aptitude: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' },
  College: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
  'Placement Preparation': { bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/30' },
  Personal: { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30' },
  Other: { bg: 'bg-surface-700/50', text: 'text-surface-300', border: 'border-surface-600' },
};

const PRIORITY_BADGES: Record<TaskPriority, { text: string; color: string }> = {
  Low: { text: 'Low', color: 'text-surface-400 bg-surface-800 border-surface-700' },
  Medium: { text: 'Medium', color: 'text-blue-400 bg-blue-500/15 border-blue-500/30' },
  High: { text: 'High', color: 'text-amber-400 bg-amber-500/15 border-amber-500/30' },
  Urgent: { text: 'Urgent', color: 'text-rose-400 bg-rose-500/15 border-rose-500/30 font-bold' },
};

export function TaskCard({
  task,
  onToggleStatus,
  onStartTimer,
  onPauseTimer,
  onStopTimer,
  onEdit,
  onDelete,
  onReschedule,
  onToggleSubTask,
  onAddSubTask,
  onDeleteSubTask,
}: TaskCardProps) {
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [elapsedSecs, setElapsedSecs] = useState(0);
  const [showMenu, setShowMenu] = useState(false);

  const isCompleted = task.status === 'completed';
  const isInProgress = task.status === 'in_progress' || task.timer_active;
  const isSkipped = task.status === 'skipped';
  const catStyle = CATEGORY_STYLES[task.category] || CATEGORY_STYLES.Other;
  const priorityStyle = PRIORITY_BADGES[task.priority] || PRIORITY_BADGES.Medium;

  // Real-time ticking for active stopwatch
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (task.timer_active && task.timer_started_at) {
      const updateElapsed = () => {
        const secs = Math.floor((Date.now() - (task.timer_started_at || Date.now())) / 1000);
        setElapsedSecs(Math.max(0, secs));
      };
      updateElapsed();
      interval = setInterval(updateElapsed, 1000);
    } else {
      setElapsedSecs(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [task.timer_active, task.timer_started_at]);

  const totalMinutesSpent = (task.actual_time_spent || 0) + Math.floor(elapsedSecs / 60);

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (newSubtaskTitle.trim()) {
      onAddSubTask(task.id, newSubtaskTitle.trim());
      setNewSubtaskTitle('');
    }
  };

  const completedSubtasksCount = task.subtasks?.filter((s) => s.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  return (
    <div
      className={`rounded-2xl border transition-all p-4 ${
        isCompleted
          ? 'bg-surface-900/40 border-surface-800/60 opacity-80'
          : isInProgress
          ? 'bg-surface-900 border-primary-500/40 shadow-lg shadow-primary-500/10'
          : 'bg-surface-900/90 border-surface-800 hover:border-surface-700'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Checkbox Status Button */}
        <button
          onClick={() => onToggleStatus(task.id)}
          className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
            isCompleted
              ? 'bg-emerald-500 text-white'
              : 'border border-surface-600 text-surface-400 hover:border-primary-400 hover:text-white'
          }`}
          title={isCompleted ? 'Mark not started' : 'Mark completed'}
        >
          {isCompleted ? <CheckCircle2 className="w-5 h-5 fill-emerald-500 text-white" /> : <Circle className="w-4 h-4" />}
        </button>

        {/* Center Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {/* Category Pill */}
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
            >
              {task.category}
            </span>

            {/* Priority */}
            <span className={`text-[10px] px-1.5 py-0.5 rounded border ${priorityStyle.color}`}>
              {priorityStyle.text}
            </span>

            {/* Recurrence Pill */}
            {task.recurrence && task.recurrence !== 'none' && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-800 border border-surface-700 text-surface-300 flex items-center gap-1">
                <Repeat className="w-2.5 h-2.5 text-cyan-400" />
                <span className="capitalize">{task.recurrence}</span>
              </span>
            )}

            {/* Postponed Warning */}
            {task.postponed_count && task.postponed_count > 0 ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30 flex items-center gap-0.5">
                <AlertTriangle className="w-2.5 h-2.5" />
                <span>Postponed {task.postponed_count}x</span>
              </span>
            ) : null}

            {/* Related Skill */}
            {task.related_skill && (
              <span className="text-[10px] text-surface-400 flex items-center gap-1">
                <Tag className="w-2.5 h-2.5 text-primary-400" />
                <span>{task.related_skill}</span>
              </span>
            )}
          </div>

          <h3
            className={`text-sm sm:text-base font-semibold leading-snug tracking-tight ${
              isCompleted ? 'line-through text-surface-400' : 'text-white'
            }`}
          >
            {task.title}
          </h3>

          {task.description && (
            <p className="text-xs text-surface-300/80 mt-1 line-clamp-2">{task.description}</p>
          )}

          {/* Time & Duration Info */}
          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs text-surface-300">
            {task.start_time && (
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-surface-400" />
                <span>
                  {task.start_time} {task.end_time ? `– ${task.end_time}` : ''}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1">
              <span className="text-surface-400">Est:</span>
              <span className="font-medium text-white">{task.estimated_duration}m</span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-surface-400">Actual:</span>
              <span
                className={`font-semibold ${
                  totalMinutesSpent > task.estimated_duration ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {totalMinutesSpent}m
              </span>
              {task.timer_active && (
                <span className="text-[11px] text-primary-400 font-mono animate-pulse">
                  ({Math.floor(elapsedSecs / 60)}m {elapsedSecs % 60}s)
                </span>
              )}
            </div>

            {totalSubtasks > 0 && (
              <button
                onClick={() => setShowSubtasks(!showSubtasks)}
                className="text-[11px] text-primary-400 hover:text-primary-300 font-medium flex items-center gap-1 transition-colors"
              >
                <span>
                  Subtasks: {completedSubtasksCount}/{totalSubtasks}
                </span>
                {showSubtasks ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>

        {/* Actions & Timer Buttons */}
        <div className="flex items-center gap-1">
          {/* Stopwatch controls */}
          {!isCompleted && (
            <div className="flex items-center bg-surface-800/80 p-0.5 rounded-xl border border-surface-700">
              {task.timer_active ? (
                <>
                  <button
                    onClick={() => onPauseTimer(task.id)}
                    className="p-1.5 rounded-lg text-amber-400 hover:bg-surface-700 transition-colors"
                    title="Pause Timer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onStopTimer(task.id)}
                    className="p-1.5 rounded-lg text-emerald-400 hover:bg-surface-700 transition-colors"
                    title="Finish & Complete"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                </>
              ) : (
                <button
                  onClick={() => onStartTimer(task.id)}
                  className="p-1.5 rounded-lg text-primary-400 hover:bg-surface-700 transition-colors"
                  title="Start Timer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                </button>
              )}
            </div>
          )}

          {/* More options menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <div
                className="absolute right-0 top-8 z-30 w-40 bg-surface-900 border border-surface-700 rounded-xl shadow-xl py-1 text-xs"
                onMouseLeave={() => setShowMenu(false)}
              >
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onEdit(task);
                  }}
                  className="w-full text-left px-3 py-2 text-surface-200 hover:bg-surface-800 flex items-center gap-2"
                >
                  <Edit2 className="w-3.5 h-3.5 text-primary-400" />
                  <span>Edit Task</span>
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onReschedule(task);
                  }}
                  className="w-full text-left px-3 py-2 text-surface-200 hover:bg-surface-800 flex items-center gap-2"
                >
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  <span>Reschedule</span>
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    setShowSubtasks(true);
                  }}
                  className="w-full text-left px-3 py-2 text-surface-200 hover:bg-surface-800 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Add Subtask</span>
                </button>
                <div className="border-t border-surface-800 my-1"></div>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onDelete(task.id);
                  }}
                  className="w-full text-left px-3 py-2 text-rose-400 hover:bg-rose-500/10 flex items-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Subtasks Accordion */}
      {showSubtasks && (
        <div className="mt-3.5 pt-3 border-t border-surface-800/80 pl-9 space-y-2">
          {task.subtasks?.map((st) => (
            <div key={st.id} className="flex items-center justify-between gap-2 group">
              <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={() => onToggleSubTask(task.id, st.id)}
                  className="w-3.5 h-3.5 rounded border-surface-600 bg-surface-800 text-primary-600 focus:ring-0 focus:outline-none"
                />
                <span
                  className={`text-xs ${
                    st.completed ? 'line-through text-surface-400' : 'text-surface-200'
                  }`}
                >
                  {st.title}
                </span>
              </label>
              <button
                onClick={() => onDeleteSubTask(task.id, st.id)}
                className="opacity-0 group-hover:opacity-100 text-surface-500 hover:text-rose-400 p-1 transition-opacity"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}

          {/* Add Subtask input */}
          <form onSubmit={handleAddSub} className="flex items-center gap-2 mt-2">
            <input
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              placeholder="Add subtask..."
              className="flex-1 bg-surface-950 border border-surface-800 rounded-lg px-2.5 py-1 text-xs text-white placeholder-surface-500 focus:outline-none focus:border-primary-500"
            />
            <button
              type="submit"
              disabled={!newSubtaskTitle.trim()}
              className="px-2.5 py-1 bg-surface-800 hover:bg-surface-700 disabled:opacity-40 text-primary-300 rounded-lg text-xs font-medium"
            >
              Add
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
