'use client';

import React, { useState } from 'react';
import { RoutineSuggestion, RoutineIssueType } from '@/types';
import {
  Lightbulb,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Clock,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  ThumbsDown,
} from 'lucide-react';

interface RoutineInsightsViewProps {
  suggestions: RoutineSuggestion[];
  onAcceptSuggestion: (id: string, actionType: string, payload?: any) => void;
  onDismissSuggestion: (id: string) => void;
  onMarkNotUseful: (id: string) => void;
}

const SEVERITY_CONFIG = {
  critical: {
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    text: 'text-rose-400',
    icon: AlertTriangle,
    badge: 'Critical Routine Issue',
  },
  warning: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    text: 'text-amber-400',
    icon: AlertTriangle,
    badge: 'Routine Bottleneck',
  },
  info: {
    bg: 'bg-primary-500/10',
    border: 'border-primary-500/30',
    text: 'text-primary-400',
    icon: Info,
    badge: 'Optimization Tip',
  },
};

export function RoutineInsightsView({
  suggestions,
  onAcceptSuggestion,
  onDismissSuggestion,
  onMarkNotUseful,
}: RoutineInsightsViewProps) {
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  const pendingSuggestions = suggestions.filter((s) => s.status === 'pending');
  const filtered = filterSeverity === 'all'
    ? pendingSuggestions
    : pendingSuggestions.filter((s) => s.severity === filterSeverity);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-400" />
            <span>Routine Insights & Problem Detection</span>
          </h2>
          <p className="text-xs text-surface-400">
            Automated analysis of overplanning, missed sessions, estimation errors, and skill gaps.
          </p>
        </div>

        {/* Severity Filter Pills */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setFilterSeverity('all')}
            className={`px-2.5 py-1 rounded-xl transition-colors ${
              filterSeverity === 'all'
                ? 'bg-surface-700 text-white font-semibold'
                : 'bg-surface-900 text-surface-400 hover:text-white border border-surface-800'
            }`}
          >
            All ({pendingSuggestions.length})
          </button>
          <button
            onClick={() => setFilterSeverity('warning')}
            className={`px-2.5 py-1 rounded-xl transition-colors ${
              filterSeverity === 'warning'
                ? 'bg-amber-600 text-white font-semibold'
                : 'bg-surface-900 text-amber-400 hover:text-white border border-amber-500/30'
            }`}
          >
            Warnings
          </button>
          <button
            onClick={() => setFilterSeverity('info')}
            className={`px-2.5 py-1 rounded-xl transition-colors ${
              filterSeverity === 'info'
                ? 'bg-primary-600 text-white font-semibold'
                : 'bg-surface-900 text-primary-400 hover:text-white border border-primary-500/30'
            }`}
          >
            Tips
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center rounded-2xl bg-surface-900/60 border border-surface-800">
          <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-90" />
          <h3 className="text-sm font-semibold text-white">Your Routine is Balanced & Healthy!</h3>
          <p className="text-xs text-surface-400 max-w-sm mx-auto mt-1">
            No overplanning, schedule conflicts, or severe duration underestimations detected right now. Keep logging actual sessions to maintain accuracy.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((sug) => {
            const sev = SEVERITY_CONFIG[sug.severity] || SEVERITY_CONFIG.info;
            const Icon = sev.icon;

            return (
              <div
                key={sug.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${sev.bg} ${sev.border}`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`p-1 rounded-lg ${sev.bg} ${sev.text}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${sev.text}`}>
                        {sev.badge}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-white tracking-tight">
                        {sug.title}
                      </h4>
                    </div>
                  </div>
                </div>

                {/* Detected Issue & Evidence */}
                <div className="bg-surface-950/60 rounded-xl p-3 border border-surface-800/80 mb-3 space-y-1.5 text-xs">
                  <div>
                    <span className="text-surface-400 font-medium">Issue Detected: </span>
                    <span className="text-white font-semibold">{sug.detected_issue}</span>
                  </div>
                  <div>
                    <span className="text-surface-400 font-medium">Data Evidence: </span>
                    <span className="text-surface-300">{sug.evidence}</span>
                  </div>
                </div>

                {/* Practical Recommendation */}
                <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 mb-3 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-white">Recommendation: </strong>
                    <span>{sug.recommendation}</span>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-800/60">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAcceptSuggestion(sug.id, sug.action_type, sug.action_payload)}
                      className="px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Apply Suggestion</span>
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
                    className="text-[11px] text-surface-500 hover:text-surface-300 flex items-center gap-1 transition-colors"
                    title="Help the engine calibrate recommendations"
                  >
                    <ThumbsDown className="w-3 h-3" />
                    <span>Not Useful</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
