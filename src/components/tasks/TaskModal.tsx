'use client';

import React, { useState, useEffect } from 'react';
import {
  DailyTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  TaskRecurrence,
  SubTask,
} from '@/types';
import { X, Plus, Trash2, Calendar, Clock, Tag, Repeat, AlignLeft } from 'lucide-react';
import { generateUUID } from '@/lib/store';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => void;
  initialTask?: DailyTask | null;
  defaultDate?: string;
}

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

const PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

const RECURRENCES: { label: string; value: TaskRecurrence }[] = [
  { label: 'None', value: 'none' },
  { label: 'Daily', value: 'daily' },
  { label: 'Weekdays (Mon-Fri)', value: 'weekdays' },
  { label: 'Weekends (Sat-Sun)', value: 'weekends' },
  { label: 'Weekly', value: 'weekly' },
];

export function TaskModal({
  isOpen,
  onClose,
  onSave,
  initialTask,
  defaultDate,
}: TaskModalProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('DSA');
  const [date, setDate] = useState(defaultDate || todayStr);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState(60);
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [actualTimeSpent, setActualTimeSpent] = useState(0);
  const [notes, setNotes] = useState('');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [relatedSkill, setRelatedSkill] = useState('');
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setCategory(initialTask.category || 'DSA');
      setDate(initialTask.date || todayStr);
      setStartTime(initialTask.start_time || '');
      setEndTime(initialTask.end_time || '');
      setEstimatedDuration(initialTask.estimated_duration || 60);
      setPriority(initialTask.priority || 'Medium');
      setStatus(initialTask.status || 'not_started');
      setActualTimeSpent(initialTask.actual_time_spent || 0);
      setNotes(initialTask.notes || '');
      setRecurrence(initialTask.recurrence || 'none');
      setRelatedSkill(initialTask.related_skill || '');
      setSubtasks(initialTask.subtasks || []);
    } else {
      setTitle('');
      setDescription('');
      setCategory('DSA');
      setDate(defaultDate || todayStr);
      setStartTime('');
      setEndTime('');
      setEstimatedDuration(60);
      setPriority('Medium');
      setStatus('not_started');
      setActualTimeSpent(0);
      setNotes('');
      setRecurrence('none');
      setRelatedSkill('');
      setSubtasks([]);
    }
    setError('');
  }, [initialTask, defaultDate, isOpen, todayStr]);

  if (!isOpen) return null;

  const handleAddSubtask = () => {
    if (newSubtaskInput.trim()) {
      setSubtasks((prev) => [
        ...prev,
        { id: generateUUID(), title: newSubtaskInput.trim(), completed: false },
      ]);
      setNewSubtaskInput('');
    }
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    onSave({
      title: title.trim(),
      description: description.trim() || null,
      category,
      date,
      start_time: startTime || null,
      end_time: endTime || null,
      estimated_duration: Number(estimatedDuration) || 60,
      priority,
      status,
      actual_time_spent: Number(actualTimeSpent) || 0,
      notes: notes.trim() || null,
      recurrence,
      related_skill: relatedSkill.trim() || null,
      subtasks,
      postponed_count: initialTask?.postponed_count || 0,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-surface-900 border border-surface-700 w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-surface-800 pb-3 mb-4">
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
            {initialTask ? 'Edit Task' : 'Create Daily Task'}
          </h2>
          <button
            onClick={onClose}
            className="text-surface-400 hover:text-white p-1 rounded-lg hover:bg-surface-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Title */}
          <div>
            <label className="block text-surface-300 font-medium mb-1">
              Task Title <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Solve 3 Binary Tree Problems, Build Auth Flow"
              className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white placeholder-surface-500 focus:outline-none focus:border-primary-500 text-xs sm:text-sm"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-surface-300 font-medium mb-1">Description (Optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Specific problems, documentation links, or goals..."
              rows={2}
              className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white placeholder-surface-500 focus:outline-none focus:border-primary-500 text-xs resize-none"
            />
          </div>

          {/* Category & Priority Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Date & Recurrence Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Scheduled Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Recurrence</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {RECURRENCES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Start Time, End Time & Duration */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Est. Duration</label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="5"
                  step="5"
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(Number(e.target.value))}
                  className="w-full bg-surface-950 border border-surface-700 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-primary-500 text-xs"
                />
                <span className="text-surface-400">m</span>
              </div>
            </div>
          </div>

          {/* Duration quick chips */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-surface-400">Quick Est:</span>
            {[30, 45, 60, 90, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setEstimatedDuration(mins)}
                className={`px-2 py-0.5 rounded-lg border text-[10px] transition-colors ${
                  estimatedDuration === mins
                    ? 'bg-primary-600 border-primary-500 text-white'
                    : 'bg-surface-800 border-surface-700 text-surface-300 hover:text-white'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>

          {/* Related Skill & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Related Skill / Subject</label>
              <input
                type="text"
                value={relatedSkill}
                onChange={(e) => setRelatedSkill(e.target.value)}
                placeholder="e.g., Dynamic Programming, Next.js, DBMS"
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white placeholder-surface-500 focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="skipped">Skipped</option>
              </select>
            </div>
          </div>

          {/* Subtasks Section */}
          <div>
            <label className="block text-surface-300 font-medium mb-1">Subtasks Checklist</label>
            <div className="space-y-1.5 mb-2 max-h-32 overflow-y-auto pr-1">
              {subtasks.map((st) => (
                <div key={st.id} className="flex items-center justify-between gap-2 p-1.5 bg-surface-950 rounded-lg border border-surface-800">
                  <span className="text-xs text-surface-200 truncate">{st.title}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubtask(st.id)}
                    className="text-surface-500 hover:text-rose-400 p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtaskInput}
                onChange={(e) => setNewSubtaskInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Add subtask and press Enter..."
                className="flex-1 bg-surface-950 border border-surface-700 rounded-xl px-3 py-1.5 text-white placeholder-surface-500 focus:outline-none focus:border-primary-500 text-xs"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="px-3 py-1.5 bg-surface-800 hover:bg-surface-700 text-primary-300 rounded-xl text-xs font-medium"
              >
                Add
              </button>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-surface-300 hover:text-white hover:bg-surface-800 transition-colors text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold shadow-md shadow-primary-600/30 transition-all"
            >
              {initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
