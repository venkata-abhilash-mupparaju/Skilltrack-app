// SkillTrack Routine Intelligence & Problem Detection Engine
// Mathematically analyzes user tasks, logs, DSA problems, and study sessions to identify routine bottlenecks.

import {
  DailyTask,
  StudySession,
  SessionLog,
  DsaProblem,
  PlacementProfile,
  RoutineSuggestion,
  RoutineIssueType,
} from '@/types';

function parseTimeToMinutes(timeStr?: string | null): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10));
  return (h || 0) * 60 + (m || 0);
}

function getDayDiff(dateStr1: string, dateStr2: string): number {
  const d1 = new Date(dateStr1).getTime();
  const d2 = new Date(dateStr2).getTime();
  return Math.round(Math.abs(d1 - d2) / (1000 * 60 * 60 * 24));
}

export function analyzeDailyRoutine(params: {
  dailyTasks: DailyTask[];
  sessions: StudySession[];
  sessionLogs: SessionLog[];
  dsaProblems: DsaProblem[];
  placementProfile?: PlacementProfile | null;
}): RoutineSuggestion[] {
  const { dailyTasks, sessions, sessionLogs, dsaProblems, placementProfile } = params;
  const suggestions: RoutineSuggestion[] = [];
  const todayStr = new Date().toISOString().split('T')[0];

  const recentDays = 7;
  const pastDates: string[] = [];
  for (let i = 0; i < recentDays; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    pastDates.push(d.toISOString().split('T')[0]);
  }

  const recentTasks = dailyTasks.filter((t) => pastDates.includes(t.date));

  // --------------------------------------------------------------------------
  // 1. OVERPLANNING DETECTION
  // --------------------------------------------------------------------------
  let totalPlannedMins = 0;
  let totalActualMins = 0;
  let daysWithTasks = 0;

  pastDates.forEach((dateKey) => {
    const dayTasks = dailyTasks.filter((t) => t.date === dateKey);
    if (dayTasks.length > 0) {
      daysWithTasks++;
      totalPlannedMins += dayTasks.reduce((acc, t) => acc + (t.estimated_duration || 0), 0);
      totalActualMins += dayTasks.reduce((acc, t) => acc + (t.actual_time_spent || 0), 0);
    }
  });

  if (daysWithTasks >= 2) {
    const avgPlannedHours = totalPlannedMins / 60 / daysWithTasks;
    const avgActualHours = totalActualMins / 60 / daysWithTasks;

    if (avgPlannedHours > avgActualHours * 1.35 && avgPlannedHours - avgActualHours >= 1.0) {
      suggestions.push({
        id: `sug_overplanning_${Date.now()}`,
        issue_type: 'overplanning',
        title: 'Overplanning Study Targets Detected',
        detected_issue: `You are consistently planning ${avgPlannedHours.toFixed(1)} hours/day but completing an average of ${avgActualHours.toFixed(1)} hours/day.`,
        evidence: `Over the past ${daysWithTasks} active days, total planned time was ${(totalPlannedMins / 60).toFixed(1)}h while logged study time was ${(totalActualMins / 60).toFixed(1)}h (completion ratio: ${Math.round((totalActualMins / Math.max(1, totalPlannedMins)) * 100)}%).`,
        recommendation: `Reduce your daily planned workload by ~${Math.round((avgPlannedHours - avgActualHours) * 60)} minutes. Realistic targets boost consistency and prevent burnout.`,
        action_type: 'reduce_target',
        action_payload: { suggestedMaxDailyHours: Math.round(avgActualHours * 1.1 * 10) / 10 },
        severity: 'warning',
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. REPEATEDLY MISSED & POSTPONED TASKS
  // --------------------------------------------------------------------------
  const postponedTasks = dailyTasks.filter((t) => (t.postponed_count || 0) >= 2);
  if (postponedTasks.length > 0) {
    const worst = postponedTasks.sort((a, b) => (b.postponed_count || 0) - (a.postponed_count || 0))[0];
    suggestions.push({
      id: `sug_postponed_${worst.id}`,
      issue_type: 'repeatedly_missed',
      title: `Task "${worst.title}" Frequently Postponed`,
      detected_issue: `You have rescheduled "${worst.title}" ${worst.postponed_count} times without completing it.`,
      evidence: `Task in category "${worst.category}" has an estimated duration of ${worst.estimated_duration}m and was postponed ${worst.postponed_count}x.`,
      recommendation: `Break "${worst.title}" into 2 smaller 20-30 minute subtasks, or reschedule it to your peak focus hours on the weekend.`,
      action_type: 'split_task',
      action_payload: { taskId: worst.id },
      severity: 'warning',
      status: 'pending',
      created_at: new Date().toISOString(),
    });
  }

  // --------------------------------------------------------------------------
  // 3. SCHEDULE CONFLICTS & LACK OF BUFFERS
  // --------------------------------------------------------------------------
  const todayTasksWithTimes = dailyTasks
    .filter((t) => t.date === todayStr && t.start_time && t.end_time)
    .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));

  for (let i = 0; i < todayTasksWithTimes.length - 1; i++) {
    const t1 = todayTasksWithTimes[i];
    const t2 = todayTasksWithTimes[i + 1];

    const end1 = parseTimeToMinutes(t1.end_time);
    const start2 = parseTimeToMinutes(t2.start_time);

    if (end1 > start2) {
      suggestions.push({
        id: `sug_conflict_${t1.id}_${t2.id}`,
        issue_type: 'schedule_conflict',
        title: `Time Conflict: "${t1.title}" and "${t2.title}"`,
        detected_issue: `"${t1.title}" ends at ${t1.end_time}, but "${t2.title}" starts earlier at ${t2.start_time}.`,
        evidence: `Direct schedule overlap of ${end1 - start2} minutes on ${t1.date}.`,
        recommendation: `Adjust the start time of "${t2.title}" to at least ${t1.end_time} plus a 10-minute break.`,
        action_type: 'reschedule',
        action_payload: { taskId: t2.id, suggestedStartTime: t1.end_time },
        severity: 'critical',
        status: 'pending',
        created_at: new Date().toISOString(),
      });
      break;
    } else if (start2 - end1 < 5 && end1 === start2) {
      suggestions.push({
        id: `sug_buffer_${t1.id}_${t2.id}`,
        issue_type: 'schedule_conflict',
        title: `No Transition Buffer Between Sessions`,
        detected_issue: `"${t1.title}" finishes right at ${t1.end_time} with 0 minutes buffer before "${t2.title}".`,
        evidence: `Back-to-back scheduling causes cognitive fatigue and delayed starts.`,
        recommendation: `Add a 10 to 15-minute rest transition buffer between intense study blocks.`,
        action_type: 'add_buffer',
        action_payload: { taskId: t2.id },
        severity: 'info',
        status: 'pending',
        created_at: new Date().toISOString(),
      });
      break;
    }
  }

  // --------------------------------------------------------------------------
  // 4. POOR TIME ESTIMATION
  // --------------------------------------------------------------------------
  const completedRecentTasks = recentTasks.filter(
    (t) => t.status === 'completed' && t.actual_time_spent > 0 && t.estimated_duration > 0
  );

  const categoryEstimationStats: Record<string, { totalEst: number; totalAct: number; count: number }> = {};
  completedRecentTasks.forEach((t) => {
    if (!categoryEstimationStats[t.category]) {
      categoryEstimationStats[t.category] = { totalEst: 0, totalAct: 0, count: 0 };
    }
    categoryEstimationStats[t.category].totalEst += t.estimated_duration;
    categoryEstimationStats[t.category].totalAct += t.actual_time_spent;
    categoryEstimationStats[t.category].count++;
  });

  Object.entries(categoryEstimationStats).forEach(([cat, data]) => {
    if (data.count >= 2) {
      const avgEst = Math.round(data.totalEst / data.count);
      const avgAct = Math.round(data.totalAct / data.count);

      if (avgAct >= avgEst * 1.4 && avgAct - avgEst >= 20) {
        suggestions.push({
          id: `sug_underestimate_${cat}`,
          issue_type: 'poor_time_estimation',
          title: `Underestimating ${cat} Duration`,
          detected_issue: `Your ${cat} sessions usually take ${avgAct}m, but you typically schedule only ${avgEst}m.`,
          evidence: `Across ${data.count} recent ${cat} tasks, actual time logged exceeded estimated time by ${avgAct - avgEst} minutes on average.`,
          recommendation: `Increase the scheduled duration for ${cat} tasks to ${Math.round(avgAct / 15) * 15} minutes to reflect your actual learning speed.`,
          action_type: 'reduce_target',
          action_payload: { category: cat, suggestedDuration: avgAct },
          severity: 'info',
          status: 'pending',
          created_at: new Date().toISOString(),
        });
      }
    }
  });

  // --------------------------------------------------------------------------
  // 5. UNBALANCED LEARNING (PLACEMENT ROADMAP ALIGNMENT)
  // --------------------------------------------------------------------------
  const categoryHours: Record<string, number> = {};
  recentTasks.forEach((t) => {
    categoryHours[t.category] = (categoryHours[t.category] || 0) + (t.actual_time_spent || t.estimated_duration || 0);
  });

  const totalLoggedMins = Object.values(categoryHours).reduce((a, b) => a + b, 0);

  if (totalLoggedMins >= 180) {
    const dsaMins = categoryHours['DSA'] || 0;
    const devMins = categoryHours['Development'] || 0;
    const coreCsMins = categoryHours['Core Computer Science'] || 0;

    const targetRole = placementProfile?.target_role || 'Software Development Engineer';

    // If student spends > 80% time on DSA but 0 on Development or Core CS
    if (dsaMins / totalLoggedMins > 0.8 && devMins === 0) {
      suggestions.push({
        id: `sug_unbalanced_dsa_dev`,
        issue_type: 'unbalanced_learning',
        title: 'Heavily Skewed Study Time (DSA vs Development)',
        detected_issue: `You spent ${Math.round((dsaMins / totalLoggedMins) * 100)}% of your time on DSA, but logged 0 hours on Development.`,
        evidence: `For target role "${targetRole}", technical interviewers look for strong real-world projects and full-stack development skills alongside problem-solving.`,
        recommendation: `Schedule at least two 1-hour Development blocks this week to balance DSA practice with portfolio building.`,
        action_type: 'rebalance',
        action_payload: { recommendedCategory: 'Development' },
        severity: 'warning',
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    } else if (dsaMins / totalLoggedMins > 0.85 && coreCsMins === 0) {
      suggestions.push({
        id: `sug_unbalanced_core_cs`,
        issue_type: 'unbalanced_learning',
        title: 'Core CS Subjects Overlooked (DBMS/OS/Networks)',
        detected_issue: `0 hours logged for Core Computer Science subjects in the last 7 days.`,
        evidence: `Top placement interviews heavily test Operating Systems, DBMS (SQL & ACID), and Computer Networks.`,
        recommendation: `Incorporate one 45-minute Core CS revision topic (e.g. SQL Indexing or Process Scheduling) this week.`,
        action_type: 'rebalance',
        action_payload: { recommendedCategory: 'Core Computer Science' },
        severity: 'info',
        status: 'pending',
        created_at: new Date().toISOString(),
      });
    }
  }

  // --------------------------------------------------------------------------
  // 6. LACK OF REVISION DETECTION (SPACED REPETITION)
  // --------------------------------------------------------------------------
  const oldSolvedProblems = dsaProblems.filter((p) => {
    if (p.status !== 'Solved') return false;
    const diffDays = getDayDiff(todayStr, p.solved_at || todayStr);
    return diffDays >= 14;
  });

  const recentRevisionTasks = recentTasks.filter(
    (t) => t.category === 'Other' || t.related_skill?.toLowerCase().includes('revision') || t.title.toLowerCase().includes('revision')
  );

  if (oldSolvedProblems.length >= 5 && recentRevisionTasks.length === 0) {
    const sample = oldSolvedProblems.slice(0, 3).map((p) => p.title).join(', ');
    suggestions.push({
      id: `sug_lack_of_revision_${Date.now()}`,
      issue_type: 'lack_of_revision',
      title: 'Spaced Repetition Alert: DSA Revision Due',
      detected_issue: `You have ${oldSolvedProblems.length} DSA problems solved over 2 weeks ago that have not been revised.`,
      evidence: `Problems like "${sample}" are at risk of forgetting without spaced practice.`,
      recommendation: `Schedule a 45-minute revision sprint to re-solve 2 previously completed problems without looking at notes.`,
      action_type: 'add_revision',
      action_payload: { problemIds: oldSolvedProblems.slice(0, 3).map((p) => p.id) },
      severity: 'info',
      status: 'pending',
      created_at: new Date().toISOString(),
    });
  }

  return suggestions;
}
