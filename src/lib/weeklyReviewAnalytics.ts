// SkillTrack Weekly Routine Review & Analytics Engine
// Computes data-grounded productivity metrics and weekly summaries from real task and session logs.

import {
  DailyTask,
  StudySession,
  SessionLog,
  DsaProblem,
  WeeklyRoutineReviewData,
} from '@/types';

export function computeWeeklyRoutineReview(params: {
  dailyTasks: DailyTask[];
  sessionLogs: SessionLog[];
  dsaProblems: DsaProblem[];
  weekOffset?: number; // 0 = current week, 1 = previous week, etc.
}): WeeklyRoutineReviewData {
  const { dailyTasks, sessionLogs, dsaProblems, weekOffset = 0 } = params;

  // Compute start (Monday) and end (Sunday) of the target week
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 is Sunday, 1 is Monday...
  const distanceToMonday = (dayOfWeek + 6) % 7;

  const monday = new Date(now);
  monday.setDate(now.getDate() - distanceToMonday - weekOffset * 7);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const formatYmd = (d: Date) => d.toISOString().split('T')[0];
  const weekStart = formatYmd(monday);
  const weekEnd = formatYmd(sunday);

  // Filter items that fall strictly within this 7-day range
  const weekTasks = dailyTasks.filter((t) => t.date >= weekStart && t.date <= weekEnd);
  const weekLogs = sessionLogs.filter((l) => l.date >= weekStart && l.date <= weekEnd);
  const weekDsa = dsaProblems.filter((p) => p.solved_at >= weekStart && p.solved_at <= weekEnd);

  // Group by day of week
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayStats: Record<string, { completedTasks: number; actualMins: number; count: number }> = {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = formatYmd(d);
    const name = dayNames[d.getDay()];
    dayStats[dateStr] = { completedTasks: 0, actualMins: 0, count: 0 };
  }

  let totalPlannedMins = 0;
  let totalActualMins = 0;
  let totalTasksPlanned = weekTasks.length;
  let totalTasksCompleted = 0;

  const postponedMap: Record<string, number> = {};
  const skillHoursMap: Record<string, number> = {};

  weekTasks.forEach((t) => {
    totalPlannedMins += t.estimated_duration || 0;
    const actMins = t.actual_time_spent || 0;
    totalActualMins += actMins;

    if (t.status === 'completed') {
      totalTasksCompleted++;
    }

    if (dayStats[t.date]) {
      dayStats[t.date].count++;
      if (t.status === 'completed') {
        dayStats[t.date].completedTasks++;
      }
      dayStats[t.date].actualMins += actMins;
    }

    if (t.postponed_count && t.postponed_count > 0) {
      postponedMap[t.title] = (postponedMap[t.title] || 0) + t.postponed_count;
    }

    const skillKey = t.related_skill || t.category;
    skillHoursMap[skillKey] = (skillHoursMap[skillKey] || 0) + (actMins || t.estimated_duration || 0);
  });

  // Also include sessionLogs actual duration
  weekLogs.forEach((l) => {
    if (l.status === 'completed') {
      const mins = l.duration_minutes || 60;
      totalActualMins += mins;
      if (dayStats[l.date]) {
        dayStats[l.date].actualMins += mins;
      }
    }
  });

  const activeDaysCount = Object.values(dayStats).filter((s) => s.count > 0 || s.actualMins > 0).length;
  const hasSufficientData = activeDaysCount >= 3 || totalTasksPlanned >= 4;

  const completionPercentage =
    totalTasksPlanned > 0 ? Math.round((totalTasksCompleted / totalTasksPlanned) * 100) : 0;

  // Calculate most and least productive days
  const sortedDayEntries = Object.entries(dayStats)
    .filter(([_, stats]) => stats.count > 0 || stats.actualMins > 0)
    .sort((a, b) => b[1].actualMins + b[1].completedTasks * 30 - (a[1].actualMins + a[1].completedTasks * 30));

  const mostProductiveDays = sortedDayEntries.slice(0, 2).map(([dateStr]) => {
    const d = new Date(dateStr);
    return dayNames[d.getDay()];
  });

  const leastProductiveDays = Object.entries(dayStats)
    .filter(([_, stats]) => stats.actualMins === 0 && stats.completedTasks === 0)
    .slice(0, 2)
    .map(([dateStr]) => {
      const d = new Date(dateStr);
      return dayNames[d.getDay()];
    });

  // Frequently postponed tasks
  const frequently_postponed_tasks = Object.entries(postponedMap)
    .map(([title, count]) => ({ title, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Most studied skills
  const most_studied_skills = Object.entries(skillHoursMap)
    .map(([skill, mins]) => ({ skill, hours: Math.round((mins / 60) * 10) / 10 }))
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 5);

  // Neglected placement categories
  const coreCategories = ['DSA', 'Development', 'Core Computer Science', 'Aptitude'];
  const neglected_skills = coreCategories.filter((cat) => {
    const studied = skillHoursMap[cat] || 0;
    return studied === 0;
  });

  const plannedHours = Math.round((totalPlannedMins / 60) * 10) / 10;
  const actualHours = Math.round((totalActualMins / 60) * 10) / 10;

  // Generate objective summary
  let summary = '';
  if (!hasSufficientData) {
    summary = `More tracking needed: You have logged activity on only ${activeDaysCount} day(s) this week. Continue scheduling and checking off daily tasks to unlock deep habit insights.`;
  } else {
    const ratio = plannedHours > 0 ? Math.round((actualHours / plannedHours) * 100) : 100;
    summary = `This week, you completed ${totalTasksCompleted} of ${totalTasksPlanned} planned tasks (${completionPercentage}%) and logged ${actualHours}h of study time out of ${plannedHours}h planned (${ratio}% of time target). `;

    if (mostProductiveDays.length > 0) {
      summary += `Your most productive momentum occurred on ${mostProductiveDays.join(' and ')}. `;
    }

    if (frequently_postponed_tasks.length > 0) {
      summary += `Noticeably, "${frequently_postponed_tasks[0].title}" was postponed ${frequently_postponed_tasks[0].count} times—consider breaking it into smaller pieces. `;
    }

    if (neglected_skills.length > 0) {
      summary += `To maintain placement readiness, consider allocating time to neglected areas: ${neglected_skills.join(', ')}.`;
    }
  }

  return {
    week_start: weekStart,
    week_end: weekEnd,
    total_tasks_planned: totalTasksPlanned,
    total_tasks_completed: totalTasksCompleted,
    completion_percentage: completionPercentage,
    planned_study_hours: plannedHours,
    actual_study_hours: actualHours,
    most_productive_days: mostProductiveDays,
    least_productive_days: leastProductiveDays,
    frequently_postponed_tasks,
    most_studied_skills,
    neglected_skills,
    weekly_goal_progress: completionPercentage,
    summary,
    has_sufficient_data: hasSufficientData,
  };
}
