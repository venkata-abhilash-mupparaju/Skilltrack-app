'use client';

import React from 'react';
import { SkillGapItem } from '@/types';
import { AlertCircle, Target, ArrowRight, CheckCircle2 } from 'lucide-react';

interface SkillGapCardProps {
  gaps: SkillGapItem[];
  onAddGapTask?: (gap: SkillGapItem) => void;
}

const IMPORTANCE_BADGES: Record<string, { bg: string; text: string; border: string }> = {
  Critical: { bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/30' },
  High: { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30' },
  Medium: { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30' },
};

export function SkillGapCard({ gaps, onAddGapTask }: SkillGapCardProps) {
  return (
    <div className="rounded-3xl bg-surface-900 border border-surface-800 p-5 sm:p-6 shadow-xl">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/30">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Skill Gap Analysis
            </h2>
            <p className="text-[11px] text-surface-400">
              Target role prerequisites compared against your actual tracked records
            </p>
          </div>
        </div>
      </div>

      {gaps.length === 0 ? (
        <div className="p-6 text-center rounded-2xl bg-surface-950 border border-surface-800 text-xs text-emerald-400">
          <CheckCircle2 className="w-6 h-6 mx-auto mb-1.5" />
          <span>No critical skill gaps identified! Keep maintaining your study consistency.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {gaps.map((gap, idx) => {
            const imp = IMPORTANCE_BADGES[gap.importance] || IMPORTANCE_BADGES.Medium;

            return (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-surface-950 border border-surface-800/80 space-y-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm tracking-tight">{gap.skill}</span>
                    <span className="text-[10px] text-surface-400">({gap.category})</span>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${imp.bg} ${imp.text} ${imp.border}`}>
                    {gap.importance} Priority
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-surface-900/60 p-2.5 rounded-xl border border-surface-800">
                  <div>
                    <span className="text-surface-400">Current Progress: </span>
                    <strong className="text-rose-300">{gap.current_status}</strong>
                  </div>
                  <div>
                    <span className="text-surface-400">Required Benchmark: </span>
                    <strong className="text-emerald-300">{gap.required_status}</strong>
                  </div>
                </div>

                <p className="text-surface-300 text-xs leading-relaxed">{gap.explanation}</p>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-surface-800/70">
                  <div className="text-[11px] text-primary-300 font-medium flex items-center gap-1.5">
                    <ArrowRight className="w-3 h-3 text-primary-400 shrink-0" />
                    <span>{gap.recommended_action}</span>
                  </div>

                  {onAddGapTask && (
                    <button
                      onClick={() => onAddGapTask(gap)}
                      className="px-2.5 py-1 rounded-lg bg-primary-600/20 hover:bg-primary-600/30 text-primary-300 border border-primary-500/30 font-semibold text-[11px] whitespace-nowrap transition-colors"
                    >
                      + Schedule Task
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
