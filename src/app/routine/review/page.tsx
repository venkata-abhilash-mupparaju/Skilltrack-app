'use client';

import React, { useState, useMemo } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { RoutineInsightsView } from '@/components/routine/RoutineInsightsView';
import { useSkillTrackStore } from '@/lib/store';
import { computeWeeklyRoutineReview } from '@/lib/weeklyReviewAnalytics';
import { analyzeDailyRoutine } from '@/lib/routineIntelligence';
import {
  Calendar,
  Clock,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Award,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  PieChart,
} from 'lucide-react';
import Link from 'next/link';

export default function WeeklyRoutineReviewPage() {
  const {
    user,
    profile,
    dynamicStreak,
    syncStatus,
    dailyTasks,
    sessionLogs,
    dsaProblems,
    sessions,
    placementProfile,
    routineSuggestions,
    setRoutineSuggestions,
    updateSuggestionStatus,
    addDailyTask,
    rescheduleTask,
  } = useSkillTrackStore();

  const [weekOffset, setWeekOffset] = useState<number>(0);

  // Compute weekly review strictly from actual database/localStorage records
  const reviewData = useMemo(() => {
    return computeWeeklyRoutineReview({
      dailyTasks,
      sessionLogs,
      dsaProblems,
      weekOffset,
    });
  }, [dailyTasks, sessionLogs, dsaProblems, weekOffset]);

  // Run routine intelligence engine
  const generatedSuggestions = useMemo(() => {
    return analyzeDailyRoutine({
      dailyTasks,
      sessions,
      sessionLogs,
      dsaProblems,
      placementProfile,
    });
  }, [dailyTasks, sessions, sessionLogs, dsaProblems, placementProfile]);

  const activeSuggestions = routineSuggestions.length > 0 ? routineSuggestions : generatedSuggestions;

  const handleAcceptSuggestion = (id: string, actionType: string, payload?: any) => {
    updateSuggestionStatus(id, 'accepted');

    if (actionType === 'add_revision') {
      addDailyTask({
        title: 'Spaced Repetition: DSA Revision Sprint',
        description: 'Re-solve 2 previously completed DSA problems to strengthen memory retention.',
        category: 'DSA',
        date: new Date().toISOString().split('T')[0],
        estimated_duration: 45,
        priority: 'High',
        status: 'not_started',
        actual_time_spent: 0,
        recurrence: 'none',
        related_skill: 'Revision',
        subtasks: [
          { id: '1', title: 'Pick 2 problems solved > 2 weeks ago', completed: false },
          { id: '2', title: 'Solve independently on LeetCode without peeking', completed: false },
        ],
      });
    } else if (actionType === 'rebalance' && payload?.recommendedCategory) {
      addDailyTask({
        title: `Placement Prep: ${payload.recommendedCategory} Study Block`,
        description: `Balance your preparation by dedicating time to ${payload.recommendedCategory}.`,
        category: payload.recommendedCategory,
        date: new Date().toISOString().split('T')[0],
        estimated_duration: 60,
        priority: 'High',
        status: 'not_started',
        actual_time_spent: 0,
        recurrence: 'none',
        subtasks: [],
      });
    }
  };

  return (
    <div className="space-y-6 pb-20">
      <AppHeader
        currentStreak={dynamicStreak}
        syncStatus={syncStatus}
        user={user}
        profile={profile}
      />

      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Weekly Routine Review</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
              Data Grounded
            </span>
          </h1>
          <p className="text-xs text-surface-400 mt-0.5">
            Objective evaluation of study hours, task completion, and habit consistency.
          </p>
        </div>

        {/* Week Switcher */}
        <div className="flex items-center gap-2 bg-surface-900 border border-surface-800 p-1 rounded-xl text-xs">
          <button
            onClick={() => setWeekOffset(weekOffset + 1)}
            className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-colors"
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-semibold text-white px-2">
            {weekOffset === 0 ? 'Current Week' : `${weekOffset} Week(s) Ago`} ({reviewData.week_start} to {reviewData.week_end})
          </span>

          <button
            onClick={() => setWeekOffset(Math.max(0, weekOffset - 1))}
            disabled={weekOffset === 0}
            className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 disabled:opacity-30 transition-colors"
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Data Sufficiency Warning if not enough days logged */}
      {!reviewData.has_sufficient_data && (
        <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-start gap-3 text-xs text-blue-300">
          <Sparkles className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white block font-semibold mb-0.5">Building Habit History</strong>
            <p className="text-surface-300">{reviewData.summary}</p>
          </div>
        </div>
      )}

      {/* Executive Summary Card */}
      {reviewData.has_sufficient_data && (
        <div className="rounded-3xl bg-gradient-to-br from-primary-950/40 via-surface-900 to-surface-950 border border-primary-500/30 p-5 sm:p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-2 text-primary-300 text-xs font-bold uppercase tracking-wider">
            <Award className="w-4 h-4 text-primary-400" />
            <span>Executive Performance Summary</span>
          </div>
          <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
            {reviewData.summary}
          </p>
        </div>
      )}

      {/* Weekly Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-surface-900 border border-surface-800">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Tasks Completed</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-white">{reviewData.total_tasks_completed}</span>
            <span className="text-xs text-surface-400 font-medium">/ {reviewData.total_tasks_planned}</span>
          </div>
          <div className="text-[11px] text-emerald-400 font-semibold mt-1">
            {reviewData.completion_percentage}% completion rate
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-900 border border-surface-800">
          <div className="flex items-center justify-between text-xs text-surface-400 mb-1">
            <span>Study Hours</span>
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-cyan-400">{reviewData.actual_study_hours}h</span>
            <span className="text-xs text-surface-400 font-medium">/ {reviewData.planned_study_hours}h</span>
          </div>
          <div className="text-[11px] text-surface-400 mt-1">
            {reviewData.planned_study_hours > 0
              ? `${Math.round((reviewData.actual_study_hours / reviewData.planned_study_hours) * 100)}% of planned time`
              : 'Unscheduled time'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-900 border border-surface-800">
          <div className="text-xs text-surface-400 mb-1">Most Productive</div>
          <div className="text-sm font-bold text-emerald-300 truncate">
            {reviewData.most_productive_days.length > 0
              ? reviewData.most_productive_days.join(', ')
              : 'Consistent'}
          </div>
          <div className="text-[10px] text-surface-500 mt-1">Peak task completions</div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-900 border border-surface-800">
          <div className="text-xs text-surface-400 mb-1">Least Productive</div>
          <div className="text-sm font-bold text-amber-300 truncate">
            {reviewData.least_productive_days.length > 0
              ? reviewData.least_productive_days.join(', ')
              : 'No zero days!'}
          </div>
          <div className="text-[10px] text-surface-500 mt-1">Opportunity for recovery</div>
        </div>
      </div>

      {/* Skill Balance & Frequently Postponed Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Most Studied Skills vs Neglected */}
        <div className="p-5 rounded-3xl bg-surface-900 border border-surface-800">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Subject Distribution (Hours Logged)</span>
          </h3>

          {reviewData.most_studied_skills.length === 0 ? (
            <p className="text-xs text-surface-400">No skill hours logged for this week.</p>
          ) : (
            <div className="space-y-2 mb-4">
              {reviewData.most_studied_skills.map((item) => (
                <div key={item.skill} className="flex items-center justify-between text-xs">
                  <span className="text-surface-200 font-medium">{item.skill}</span>
                  <span className="font-mono text-cyan-400 font-bold">{item.hours}h</span>
                </div>
              ))}
            </div>
          )}

          {reviewData.neglected_skills.length > 0 && (
            <div className="pt-3 border-t border-surface-800">
              <span className="text-[11px] font-semibold text-rose-400 block mb-1.5">
                ⚠️ Neglected Core Categories (0 hours this week):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {reviewData.neglected_skills.map((neg) => (
                  <span
                    key={neg}
                    className="text-[10px] px-2 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300"
                  >
                    {neg}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Frequently Postponed Tasks */}
        <div className="p-5 rounded-3xl bg-surface-900 border border-surface-800">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-400" />
            <span>Frequently Postponed Tasks</span>
          </h3>

          {reviewData.frequently_postponed_tasks.length === 0 ? (
            <div className="p-4 text-center rounded-xl bg-surface-950 border border-surface-800 text-xs text-emerald-400">
              ✓ Excellent discipline! Zero tasks were postponed repeatedly this week.
            </div>
          ) : (
            <div className="space-y-2">
              {reviewData.frequently_postponed_tasks.map((item) => (
                <div
                  key={item.title}
                  className="p-2.5 rounded-xl bg-surface-950 border border-surface-800 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-white font-medium truncate">{item.title}</span>
                  <span className="text-amber-400 font-semibold shrink-0 bg-amber-500/10 px-2 py-0.5 rounded">
                    {item.count}x postponed
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Routine Insights & Actionable Suggestions */}
      <RoutineInsightsView
        suggestions={activeSuggestions}
        onAcceptSuggestion={handleAcceptSuggestion}
        onDismissSuggestion={(id) => updateSuggestionStatus(id, 'dismissed')}
        onMarkNotUseful={(id) => updateSuggestionStatus(id, 'not_useful')}
      />
    </div>
  );
}
