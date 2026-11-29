'use client';

import React, { useState } from 'react';
import {
  PlacementRoadmap,
  PlacementPhase,
  PlacementRoadmapMilestone,
} from '@/types';
import {
  Milestone,
  CheckCircle2,
  Circle,
  Play,
  Calendar,
  Sparkles,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface RoadmapPhaseViewProps {
  roadmap: PlacementRoadmap;
  onUpdateMilestoneStatus: (
    milestoneId: string,
    status: 'not_started' | 'in_progress' | 'completed'
  ) => void;
  onGeneratePlan: () => void;
}

export function RoadmapPhaseView({
  roadmap,
  onUpdateMilestoneStatus,
  onGeneratePlan,
}: RoadmapPhaseViewProps) {
  const [selectedPhaseNum, setSelectedPhaseNum] = useState<number>(roadmap.current_phase || 1);

  const activePhase =
    roadmap.phases.find((p) => p.phase_number === selectedPhaseNum) || roadmap.phases[0];

  if (!activePhase) return null;

  return (
    <div className="rounded-3xl bg-surface-900 border border-surface-800 p-5 sm:p-6 shadow-xl space-y-5">
      {/* Top Title & Plan Generator Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              Placement Preparation Roadmap
            </h2>
            <p className="text-[11px] text-surface-400">
              Phased roadmap tailored to your graduation timeline and target role
            </p>
          </div>
        </div>

        <button
          onClick={onGeneratePlan}
          className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-primary-500/20 transition-all self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Generate Daily Study Plan</span>
        </button>
      </div>

      {/* Phase Selector Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {roadmap.phases.map((ph) => {
          const isSelected = ph.phase_number === selectedPhaseNum;
          const completedCount = ph.milestones.filter((m) => m.status === 'completed').length;
          const totalCount = ph.milestones.length;

          return (
            <button
              key={ph.phase_number}
              onClick={() => setSelectedPhaseNum(ph.phase_number)}
              className={`px-3 py-2 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-surface-950 text-surface-400 hover:text-white border border-surface-800'
              }`}
            >
              <span>Phase {ph.phase_number}</span>
              <span className="text-[10px] opacity-80">
                ({completedCount}/{totalCount})
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Phase Card */}
      <div className="p-4 rounded-2xl bg-surface-950 border border-surface-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
          <h3 className="text-sm sm:text-base font-bold text-white">{activePhase.title}</h3>
          <span className="text-xs font-semibold text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-full border border-cyan-500/30 self-start sm:self-auto">
            {activePhase.duration_weeks} Weeks Estimated
          </span>
        </div>
        <p className="text-xs text-surface-300 leading-relaxed">{activePhase.description}</p>
      </div>

      {/* Milestone Cards */}
      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider text-surface-400">
          Phase Milestones
        </h4>
        {activePhase.milestones.map((m) => {
          const isCompleted = m.status === 'completed';
          const isInProgress = m.status === 'in_progress';

          return (
            <div
              key={m.id}
              className={`p-4 rounded-2xl border transition-all ${
                isCompleted
                  ? 'bg-surface-950/40 border-surface-800 opacity-80'
                  : isInProgress
                  ? 'bg-surface-950 border-primary-500/40 shadow-sm'
                  : 'bg-surface-950 border-surface-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  {/* Status Toggle Button */}
                  <button
                    onClick={() => {
                      const nextStatus = isCompleted
                        ? 'not_started'
                        : isInProgress
                        ? 'completed'
                        : 'in_progress';
                      onUpdateMilestoneStatus(m.id, nextStatus);
                    }}
                    className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500 text-white'
                        : isInProgress
                        ? 'bg-primary-600 text-white animate-pulse'
                        : 'border border-surface-600 text-surface-400 hover:border-white'
                    }`}
                    title="Click to cycle status: Not Started -> In Progress -> Completed"
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-white" />
                    ) : isInProgress ? (
                      <Play className="w-3.5 h-3.5 fill-white" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-[10px] font-semibold text-primary-400 bg-primary-500/10 px-2 py-0.5 rounded-full border border-primary-500/20">
                        {m.category}
                      </span>
                      <span className="text-[10px] text-surface-400">
                        Est: {m.estimated_weeks} weeks
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          isCompleted
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : isInProgress
                            ? 'bg-primary-500/20 text-primary-300'
                            : 'bg-surface-800 text-surface-400'
                        }`}
                      >
                        {isCompleted
                          ? '✓ Completed'
                          : isInProgress
                          ? '⚡ In Progress'
                          : 'Pending'}
                      </span>
                    </div>

                    <h5
                      className={`text-xs sm:text-sm font-bold ${
                        isCompleted ? 'line-through text-surface-400' : 'text-white'
                      }`}
                    >
                      {m.title}
                    </h5>

                    <p className="text-xs text-surface-300/90 mt-1">{m.description}</p>

                    <div className="mt-2 text-[11px] text-emerald-400 font-medium">
                      🎯 Target: <strong>{m.target_metric}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
