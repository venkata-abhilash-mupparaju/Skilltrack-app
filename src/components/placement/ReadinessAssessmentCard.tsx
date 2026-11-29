'use client';

import React from 'react';
import { PlacementReadinessAssessment } from '@/types';
import { Clock, ShieldCheck, Target, ChevronRight, Edit3, Compass } from 'lucide-react';

interface ReadinessAssessmentCardProps {
  assessment: PlacementReadinessAssessment;
  targetRole: string;
  onEditProfile: () => void;
}

const LEVEL_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  'Strong Preparation Progress': {
    bg: 'bg-emerald-500/15',
    text: 'text-emerald-400',
    border: 'border-emerald-500/30',
  },
  Developing: {
    bg: 'bg-cyan-500/15',
    text: 'text-cyan-400',
    border: 'border-cyan-500/30',
  },
  'Needs Focused Preparation': {
    bg: 'bg-amber-500/15',
    text: 'text-amber-400',
    border: 'border-amber-500/30',
  },
  'Foundation Building': {
    bg: 'bg-purple-500/15',
    text: 'text-purple-400',
    border: 'border-purple-500/30',
  },
};

export function ReadinessAssessmentCard({
  assessment,
  targetRole,
  onEditProfile,
}: ReadinessAssessmentCardProps) {
  const levelStyle = LEVEL_STYLES[assessment.overall_level] || LEVEL_STYLES['Foundation Building'];

  const scores = [
    { label: 'Data Structures & Algorithms', score: assessment.dsa_score, color: 'bg-indigo-500' },
    { label: 'Development & Projects', score: assessment.development_score, color: 'bg-emerald-500' },
    { label: 'Core Computer Science', score: assessment.core_cs_score, color: 'bg-purple-500' },
    { label: 'Programming Foundations', score: assessment.programming_score, color: 'bg-cyan-500' },
    { label: 'Aptitude & Reasoning', score: assessment.aptitude_score, color: 'bg-amber-500' },
    { label: 'Technical Interviews', score: assessment.interview_score, color: 'bg-rose-500' },
  ];

  return (
    <div className="rounded-3xl bg-surface-900 border border-surface-800 p-5 sm:p-6 shadow-xl">
      {/* Top Banner: Countdown & Readiness Level */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-surface-800/80 pb-5 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/20">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-surface-400">Target Role:</span>
              <span className="text-xs font-bold text-white bg-surface-800 px-2 py-0.5 rounded-lg border border-surface-700">
                {targetRole}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${levelStyle.bg} ${levelStyle.text} ${levelStyle.border}`}
              >
                {assessment.overall_level}
              </span>
            </div>
          </div>
        </div>

        {/* Live Countdown & Edit Button */}
        <div className="flex items-center gap-3">
          <div className="text-right sm:text-right">
            <span className="text-[11px] text-surface-400 block">Time to Placements</span>
            <div className="text-lg sm:text-xl font-black text-amber-400 font-mono">
              {assessment.months_remaining}m {assessment.days_remaining}d
            </div>
          </div>

          <button
            onClick={onEditProfile}
            className="p-2 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-surface-300 hover:text-white transition-colors"
            title="Edit Placement Profile"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Domain Scores Breakdown */}
      <div className="space-y-3 mb-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400 mb-2">
          Preparation Readiness by Domain
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {scores.map((item) => (
            <div key={item.label} className="p-3 rounded-2xl bg-surface-950/70 border border-surface-800/80">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-surface-300 font-medium">{item.label}</span>
                <span className="font-bold text-white font-mono">{item.score}%</span>
              </div>
              <div className="w-full bg-surface-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${item.color} transition-all duration-500`}
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grounded Explanation Footer */}
      <div className="p-3.5 rounded-2xl bg-surface-950 border border-surface-800 text-xs text-surface-300">
        <p className="leading-relaxed">{assessment.explanation}</p>
      </div>
    </div>
  );
}
