'use client';

import React from 'react';
import { RoutineSuggestion } from '@/types';
import {
  Lightbulb,
  Sparkles,
  AlertTriangle,
  Info,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Plus,
  Compass,
} from 'lucide-react';
import Link from 'next/link';

interface RoutineImprovementCardProps {
  suggestions: RoutineSuggestion[];
  onAcceptSuggestion: (id: string, actionType: string, payload?: any) => void;
  onDismissSuggestion: (id: string) => void;
  onMarkNotUseful: (id: string) => void;
  todayTasksCount: number;
  hasPlacementProfile: boolean;
  onOpenAddTask?: () => void;
}

export function RoutineImprovementCard({
  suggestions,
  onAcceptSuggestion,
  onDismissSuggestion,
  onMarkNotUseful,
  todayTasksCount,
  hasPlacementProfile,
  onOpenAddTask,
}: RoutineImprovementCardProps) {
  const pending = suggestions.filter((s) => s.status === 'pending');

  return (
    <div className="rounded-3xl bg-surface-900 border border-surface-800 p-5 sm:p-6 shadow-xl">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Routine Improvement Suggestions
              </h2>
              {pending.length > 0 ? (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {pending.length} Actionable Tip(s)
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Routine Healthy
                </span>
              )}
            </div>
            <p className="text-[11px] text-surface-400">
              Automated diagnostics for overplanning, missed tasks, and schedule balance
            </p>
          </div>
        </div>

        <Link
          href="/routine/review"
          className="text-xs font-semibold text-primary-400 hover:text-primary-300 flex items-center gap-1 transition-colors px-2 py-1"
        >
          <span>Weekly Review</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* When active suggestions exist */}
      {pending.length > 0 ? (
        <div className="space-y-3">
          {pending.slice(0, 3).map((sug) => {
            const isCritical = sug.severity === 'critical';
            const isWarning = sug.severity === 'warning';

            return (
              <div
                key={sug.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isCritical
                    ? 'bg-rose-500/10 border-rose-500/30'
                    : isWarning
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-primary-500/10 border-primary-500/25'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                        isCritical
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : isWarning
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-primary-500/20 text-primary-300 border-primary-500/40'
                      }`}
                    >
                      {sug.issue_type.replace('_', ' ')}
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-white tracking-tight">
                      {sug.title}
                    </h3>
                  </div>
                </div>

                <div className="bg-surface-950/70 p-2.5 rounded-xl border border-surface-800/80 mb-2.5 text-xs space-y-1">
                  <div className="text-surface-300">
                    <span className="text-surface-400 font-medium">Issue: </span>
                    <span className="text-white font-medium">{sug.detected_issue}</span>
                  </div>
                  <div className="text-[11px] text-surface-400">
                    <span>Evidence: </span>
                    <span className="text-surface-300">{sug.evidence}</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-start gap-2 mb-3">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white">Recommendation: </strong>
                    <span>{sug.recommendation}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-surface-800/50">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAcceptSuggestion(sug.id, sug.action_type, sug.action_payload)}
                      className="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-xs flex items-center gap-1 shadow-sm transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Apply Improvement</span>
                    </button>
                    <button
                      onClick={() => onDismissSuggestion(sug.id)}
                      className="px-3 py-1.5 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-300 hover:text-white text-xs font-medium transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>

                  <button
                    onClick={() => onMarkNotUseful(sug.id)}
                    className="text-[11px] text-surface-500 hover:text-surface-300 transition-colors"
                  >
                    Not Useful
                  </button>
                </div>
              </div>
            );
          })}

          {pending.length > 3 && (
            <div className="pt-1 text-center">
              <Link
                href="/routine/review"
                className="text-xs font-semibold text-primary-400 hover:text-primary-300"
              >
                View all {pending.length} routine recommendations on Review Page →
              </Link>
            </div>
          )}
        </div>
      ) : (
        /* Helpful Proactive Suggestions when zero critical violations are detected */
        <div className="space-y-3">
          <div className="p-4 rounded-2xl bg-surface-950 border border-surface-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-white">
                  Routine Integrity Check Passed
                </h3>
                <p className="text-xs text-surface-400 mt-0.5 leading-relaxed">
                  No schedule conflicts or overplanning spikes detected. Continue tracking actual duration with the task timers to maintain high accuracy.
                </p>
              </div>
            </div>

            <Link
              href="/routine/review"
              className="px-3.5 py-1.5 rounded-xl bg-surface-800 hover:bg-surface-700 text-surface-200 text-xs font-semibold shrink-0 transition-colors"
            >
              Weekly Analytics
            </Link>
          </div>

          {todayTasksCount === 0 && onOpenAddTask && (
            <div className="p-3.5 rounded-2xl bg-primary-600/10 border border-primary-500/20 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-primary-300">
                <Sparkles className="w-4 h-4 text-primary-400 shrink-0" />
                <span>
                  <strong>Routine Tip:</strong> You have 0 tasks scheduled for today. Plan 1-2 focused study blocks to build momentum!
                </span>
              </div>
              <button
                onClick={onOpenAddTask}
                className="px-3 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-[11px] whitespace-nowrap shadow-sm"
              >
                + Plan Today
              </button>
            </div>
          )}

          {!hasPlacementProfile && (
            <div className="p-3.5 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-indigo-300">
                <Compass className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  <strong>Placement Preparation:</strong> Set your Academic Year & Target Role to unlock personalized milestones.
                </span>
              </div>
              <Link
                href="/placement"
                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] whitespace-nowrap shadow-sm"
              >
                Setup Profile
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
