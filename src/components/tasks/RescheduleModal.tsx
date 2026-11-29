'use client';

import React, { useState } from 'react';
import { DailyTask } from '@/types';
import { X, Calendar, Clock, ArrowRight } from 'lucide-react';

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: DailyTask | null;
  onReschedule: (id: string, newDate: string, newStartTime?: string, newEndTime?: string) => void;
}

export function RescheduleModal({
  isOpen,
  onClose,
  task,
  onReschedule,
}: RescheduleModalProps) {
  if (!isOpen || !task) return null;

  const today = new Date();
  const formatYmd = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Next Saturday
  const nextSat = new Date(today);
  const daysUntilSat = (6 - today.getDay() + 7) % 7 || 7;
  nextSat.setDate(today.getDate() + daysUntilSat);

  const [selectedDate, setSelectedDate] = useState(formatYmd(tomorrow));
  const [startTime, setStartTime] = useState(task.start_time || '');
  const [endTime, setEndTime] = useState(task.end_time || '');

  const handleApply = (date: string) => {
    onReschedule(task.id, date, startTime || undefined, endTime || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-surface-900 border border-surface-700 w-full max-w-sm rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-surface-800 pb-3 mb-4">
          <div className="flex items-center gap-2 text-white">
            <Calendar className="w-4 h-4 text-amber-400" />
            <h3 className="font-bold text-sm sm:text-base">Reschedule Task</h3>
          </div>
          <button
            onClick={onClose}
            className="text-surface-400 hover:text-white p-1 rounded-lg hover:bg-surface-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4">
          <p className="text-xs text-surface-400">Task to postpone:</p>
          <p className="text-xs font-semibold text-white line-clamp-1 mt-0.5">{task.title}</p>
          {task.postponed_count && task.postponed_count > 0 ? (
            <p className="text-[11px] text-amber-400 mt-1">
              ⚠️ Already postponed {task.postponed_count} time(s). Try breaking it into smaller steps!
            </p>
          ) : null}
        </div>

        {/* Quick Options */}
        <div className="space-y-2 mb-4">
          <button
            onClick={() => handleApply(formatYmd(tomorrow))}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-surface-950 hover:bg-surface-800 border border-surface-800 text-xs text-white transition-colors"
          >
            <span>Move to Tomorrow</span>
            <span className="text-surface-400 font-mono text-[11px]">{formatYmd(tomorrow)}</span>
          </button>

          <button
            onClick={() => handleApply(formatYmd(nextSat))}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-surface-950 hover:bg-surface-800 border border-surface-800 text-xs text-white transition-colors"
          >
            <span>Move to Next Weekend</span>
            <span className="text-surface-400 font-mono text-[11px]">{formatYmd(nextSat)}</span>
          </button>
        </div>

        {/* Custom Date Form */}
        <div className="space-y-3 pt-3 border-t border-surface-800 text-xs">
          <div>
            <label className="block text-surface-400 mb-1">Pick Specific Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-surface-400 mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-primary-500"
              />
            </div>
            <div>
              <label className="block text-surface-400 mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-2.5 py-1.5 text-white focus:outline-none focus:border-primary-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-surface-400 hover:text-white hover:bg-surface-800 text-xs"
            >
              Cancel
            </button>
            <button
              onClick={() => handleApply(selectedDate)}
              className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-md shadow-amber-600/20"
            >
              Reschedule
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
