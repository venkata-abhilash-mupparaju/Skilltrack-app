'use client';

import React, { useState } from 'react';
import { DailyTask } from '@/types';
import { X, Calendar, Sparkles, Check, Clock } from 'lucide-react';

interface GeneratePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  proposedTasks: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>[];
  onConfirm: (tasks: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>[]) => void;
}

export function GeneratePlanModal({
  isOpen,
  onClose,
  proposedTasks,
  onConfirm,
}: GeneratePlanModalProps) {
  const [selectedIndices, setSelectedIndices] = useState<number[]>(
    proposedTasks.map((_, i) => i)
  );

  if (!isOpen) return null;

  const toggleTask = (idx: number) => {
    if (selectedIndices.includes(idx)) {
      setSelectedIndices(selectedIndices.filter((i) => i !== idx));
    } else {
      setSelectedIndices([...selectedIndices, idx].sort());
    }
  };

  const handleApply = () => {
    const tasksToAdd = proposedTasks.filter((_, idx) => selectedIndices.includes(idx));
    onConfirm(tasksToAdd);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-surface-900 border border-surface-700 w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-surface-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-primary-600/20 text-primary-400 border border-primary-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Proposed Daily Study Plan
              </h2>
              <p className="text-[11px] text-surface-400">
                Generated from your placement roadmap & available study hours
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-surface-400 hover:text-white p-1 rounded-lg hover:bg-surface-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-surface-300 mb-3">
          Select which proposed study tasks you want to add to your daily schedule. Existing tasks will not be deleted or overwritten.
        </p>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1 mb-4">
          {proposedTasks.map((t, idx) => {
            const isSelected = selectedIndices.includes(idx);
            return (
              <div
                key={idx}
                onClick={() => toggleTask(idx)}
                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                  isSelected
                    ? 'bg-surface-950 border-primary-500/40 text-white'
                    : 'bg-surface-950/40 border-surface-800 text-surface-400 opacity-60'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="mt-0.5 w-4 h-4 rounded text-primary-600 focus:ring-0 bg-surface-800 border-surface-600"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[10px] font-semibold text-primary-400">
                      {t.category}
                    </span>
                    <span className="text-[10px] text-surface-400 font-mono">
                      {t.date} {t.start_time ? `@ ${t.start_time}` : ''}
                    </span>
                    <span className="text-[10px] text-surface-400">• {t.estimated_duration}m</span>
                  </div>
                  <p className="text-xs font-semibold truncate">{t.title}</p>
                  {t.description && (
                    <p className="text-[11px] text-surface-400 truncate mt-0.5">{t.description}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-surface-800">
          <span className="text-xs text-surface-400">
            {selectedIndices.length} task(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-surface-400 hover:text-white text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleApply}
              disabled={selectedIndices.length === 0}
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-40 text-white text-xs font-semibold shadow-md shadow-primary-600/30 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Add to My Tasks</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
