// SkillTrack Placement Intelligence & Roadmap Generator
// Generates tailored year-wise roadmaps, readiness assessments, skill gap analysis, and daily study plans.

import {
  AcademicYear,
  TargetRole,
  ProficiencyLevel,
  ReadinessLevel,
  PlacementProfile,
  PlacementRoadmap,
  PlacementPhase,
  PlacementRoadmapMilestone,
  PlacementReadinessAssessment,
  SkillGapItem,
  DailyTask,
  DsaProblem,
  SessionLog,
} from '@/types';
import { generateUUID } from '@/lib/store';

export function calculatePlacementCountdown(targetDateStr: string): { months: number; days: number; isPast: boolean } {
  const target = new Date(targetDateStr).getTime();
  const now = Date.now();
  const diffMs = target - now;

  if (diffMs <= 0) {
    return { months: 0, days: 0, isPast: true };
  }

  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const months = Math.floor(totalDays / 30);
  const days = totalDays % 30;

  return { months, days, isPast: false };
}

// --------------------------------------------------------------------------
// 1. PLACEMENT READINESS ASSESSMENT (GROUNDED IN REAL RECORDS)
// --------------------------------------------------------------------------
export function evaluatePlacementReadiness(params: {
  profile: PlacementProfile;
  dsaProblems: DsaProblem[];
  dailyTasks: DailyTask[];
  sessionLogs: SessionLog[];
}): PlacementReadinessAssessment {
  const { profile, dsaProblems, dailyTasks, sessionLogs } = params;
  const countdown = calculatePlacementCountdown(profile.placement_start_date);

  // 1. DSA Score (based on LeetCode/GFG problem counts + difficulty mix)
  const solvedCount = dsaProblems.filter((p) => p.status === 'Solved').length;
  const mediumHardCount = dsaProblems.filter(
    (p) => p.status === 'Solved' && (p.difficulty === 'Medium' || p.difficulty === 'Hard')
  ).length;

  let dsaScore = 15;
  if (profile.dsa_proficiency === 'Intermediate') dsaScore = 35;
  if (profile.dsa_proficiency === 'Advanced') dsaScore = 65;

  // Real problem rewards
  dsaScore = Math.min(100, dsaScore + solvedCount * 2 + mediumHardCount * 3);

  // 2. Development Score (based on completed development tasks & hours)
  const devTasks = dailyTasks.filter((t) => t.category === 'Development');
  const completedDevTasks = devTasks.filter((t) => t.status === 'completed').length;
  const devHours = devTasks.reduce((acc, t) => acc + (t.actual_time_spent || 0), 0) / 60;

  let devScore = profile.development_proficiency === 'Advanced' ? 60 : profile.development_proficiency === 'Intermediate' ? 40 : 20;
  devScore = Math.min(100, devScore + completedDevTasks * 5 + Math.round(devHours * 2));

  // 3. Core CS Score (DBMS, OS, Networks)
  const coreCsTasks = dailyTasks.filter((t) => t.category === 'Core Computer Science');
  const completedCoreCs = coreCsTasks.filter((t) => t.status === 'completed').length;
  let coreCsScore = Math.min(100, 20 + completedCoreCs * 15);

  // 4. Aptitude Score
  let aptScore = profile.aptitude_proficiency === 'Advanced' ? 75 : profile.aptitude_proficiency === 'Intermediate' ? 50 : 25;
  const aptTasks = dailyTasks.filter((t) => t.category === 'Aptitude' && t.status === 'completed');
  aptScore = Math.min(100, aptScore + aptTasks.length * 10);

  // 5. Programming Score
  let progScore = profile.preferred_language ? 60 : 30;
  if (solvedCount > 10) progScore = Math.min(100, progScore + 25);

  // 6. Interview Score
  let interviewScore = profile.interview_proficiency === 'Advanced' ? 70 : profile.interview_proficiency === 'Intermediate' ? 45 : 20;

  const avgScore = Math.round((dsaScore + devScore + coreCsScore + aptScore + progScore + interviewScore) / 6);

  let overall_level: ReadinessLevel = 'Foundation Building';
  if (avgScore >= 75) overall_level = 'Strong Preparation Progress';
  else if (avgScore >= 55) overall_level = 'Developing';
  else if (avgScore >= 35) overall_level = 'Needs Focused Preparation';

  // Generate skill gaps
  const skill_gaps: SkillGapItem[] = [];

  if (solvedCount < 40) {
    skill_gaps.push({
      skill: 'Data Structures & Algorithms',
      category: 'DSA',
      importance: 'Critical',
      current_status: `${solvedCount} problems logged`,
      required_status: 'Minimum 100-150 problems (Medium emphasis)',
      explanation: 'Most technical screening rounds test Arrays, Strings, Trees, and DP rigorously.',
      recommended_action: 'Increase daily problem-solving to 2-3 problems on LeetCode.',
    });
  }

  if (devHours < 15 && (profile.target_role === 'Full Stack Developer' || profile.target_role === 'Backend Developer' || profile.target_role === 'Software Development Engineer')) {
    skill_gaps.push({
      skill: 'Full-Stack / Backend Projects',
      category: 'Development',
      importance: 'High',
      current_status: `${Math.round(devHours)}h logged in Development`,
      required_status: '1-2 documented production-ready projects',
      explanation: 'Resume shortlisting for product companies heavily weights project complexity, auth, and database architecture.',
      recommended_action: 'Allocate weekend study blocks to building and deploying a complete project.',
    });
  }

  if (coreCsScore < 40) {
    skill_gaps.push({
      skill: 'Core Computer Science (DBMS & OS)',
      category: 'Core Computer Science',
      importance: 'High',
      current_status: `${completedCoreCs} Core CS tasks completed`,
      required_status: 'SQL Queries, Indexing, ACID, Process Scheduling & Deadlocks',
      explanation: 'Interviewers frequently test SQL query optimization and operating systems concepts.',
      recommended_action: 'Schedule 2 study sessions focused on SQL normalization and process synchronization.',
    });
  }

  if (profile.aptitude_proficiency === 'Beginner' && countdown.months <= 4) {
    skill_gaps.push({
      skill: 'Quantitative & Logical Aptitude',
      category: 'Aptitude',
      importance: 'Medium',
      current_status: 'Beginner Aptitude Level',
      required_status: 'Timed assessment readiness',
      explanation: 'Online assessment (OA) rounds eliminate candidates before technical interviews.',
      recommended_action: 'Practice 20 timed aptitude questions every weekend.',
    });
  }

  const explanation = `Readiness is currently at "${overall_level}" based on ${solvedCount} logged DSA problems, ${Math.round(devHours)}h of development records, and your academic timeline (${countdown.months}m ${countdown.days}d remaining).`;

  return {
    overall_level,
    months_remaining: countdown.months,
    days_remaining: countdown.days,
    programming_score: progScore,
    dsa_score: dsaScore,
    core_cs_score: coreCsScore,
    development_score: devScore,
    aptitude_score: aptScore,
    interview_score: interviewScore,
    skill_gaps,
    explanation,
  };
}

// --------------------------------------------------------------------------
// 2. YEAR-WISE & PHASED PLACEMENT ROADMAP GENERATOR
// --------------------------------------------------------------------------
export function generateYearWiseRoadmap(profile: PlacementProfile): PlacementRoadmap {
  const { academic_year, target_role, preferred_language } = profile;

  let phases: PlacementPhase[] = [];

  if (academic_year === '1st Year') {
    phases = [
      {
        phase_number: 1,
        title: 'Phase 1: Programming & Problem Solving Foundations',
        description: `Master ${preferred_language} fundamentals, memory models, pointers/references, loops, and basic recursion.`,
        duration_weeks: 12,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 1,
            title: `${preferred_language} Syntax, Types & Standard Library`,
            category: 'Programming',
            description: `Master collections/vectors, loops, functions, and time complexity Big-O.`,
            target_metric: 'Solve 25 beginner syntax & logic problems',
            estimated_weeks: 4,
            status: 'in_progress',
          },
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Basic Problem-Solving & Math Algorithms',
            category: 'DSA',
            description: 'Prime numbers, GCD, Bit manipulation, Number Theory, and Simple Recursion.',
            target_metric: 'Solve 30 logic problems',
            estimated_weeks: 4,
            status: 'not_started',
          },
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Logical Reasoning & Consistency Habit',
            category: 'Aptitude',
            description: 'Establish a daily 1-hour study habit with puzzles and pattern recognition.',
            target_metric: 'Maintain a 14-day study streak',
            estimated_weeks: 4,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 2,
        title: 'Phase 2: Fundamental Linear Data Structures',
        description: 'Arrays, Strings, Linked Lists, Stacks, and Queues with hands-on practice.',
        duration_weeks: 14,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'Arrays & Two Pointers / Sliding Window',
            category: 'DSA',
            description: 'Prefix sums, two-pointer techniques, and binary search.',
            target_metric: 'Solve 40 Array problems on LeetCode',
            estimated_weeks: 6,
            status: 'not_started',
          },
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'Linked Lists, Stacks & Queues',
            category: 'DSA',
            description: 'Singly/doubly linked lists, monotonic stack, and sliding window maximum.',
            target_metric: 'Solve 30 problems',
            estimated_weeks: 8,
            status: 'not_started',
          },
        ],
      },
    ];
  } else if (academic_year === '2nd Year') {
    phases = [
      {
        phase_number: 1,
        title: 'Phase 1: Core DSA & Trees / Graphs Mastery',
        description: 'Deep dive into Binary Trees, BSTs, Heaps, and Graph Traversals (BFS/DFS).',
        duration_weeks: 10,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Binary Trees & Tree Traversals',
            category: 'DSA',
            description: 'Inorder, Preorder, Postorder, Level-order, Lowest Common Ancestor (LCA).',
            target_metric: 'Solve 35 Tree problems (Medium)',
            estimated_weeks: 5,
            status: 'in_progress',
          },
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Graph Algorithms & Shortest Paths',
            category: 'DSA',
            description: 'BFS, DFS, Dijkstra, Topological Sort, Disjoint Set Union (DSU).',
            target_metric: 'Solve 30 Graph problems',
            estimated_weeks: 5,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 2,
        title: 'Phase 2: Object-Oriented Programming & Core CS',
        description: 'OOP 4 pillars, design principles, basic DBMS, and SQL queries.',
        duration_weeks: 8,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'OOP Concepts in Practice',
            category: 'Programming',
            description: 'Inheritance, Polymorphism, Abstraction, Encapsulation, and SOLID principles.',
            target_metric: 'Design 2 small OOP systems (Parking Lot, Library)',
            estimated_weeks: 4,
            status: 'not_started',
          },
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'Relational Databases & SQL Queries',
            category: 'Core Computer Science',
            description: 'Joins, Group By, Subqueries, Indexing, and Normalization.',
            target_metric: 'Solve 25 SQL problems on LeetCode',
            estimated_weeks: 4,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 3,
        title: 'Phase 3: Development Fundamentals & First Project',
        description: 'Build and deploy a full-stack web application with authentication and database.',
        duration_weeks: 10,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 3,
            title: 'Full-Stack CRUD Application',
            category: 'Development',
            description: 'REST API, database models, frontend UI, and deployment on Vercel/Render.',
            target_metric: '1 complete working project with GitHub README',
            estimated_weeks: 6,
            status: 'not_started',
          },
        ],
      },
    ];
  } else if (academic_year === '3rd Year') {
    // 3rd Year: High Impact Preparation for Internships & Campus Placement
    phases = [
      {
        phase_number: 1,
        title: 'Phase 1: Advanced DSA & Problem Solving (Blind 75 / Striver)',
        description: 'Dynamic Programming, Greedy Algorithms, Graphs, and Advanced Backtracking.',
        duration_weeks: 8,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Dynamic Programming (1D & 2D)',
            category: 'DSA',
            description: 'Knapsack, Longest Common Subsequence (LCS), Matrix Chain, Stock problems.',
            target_metric: 'Solve 45 DP problems',
            estimated_weeks: 4,
            status: 'in_progress',
          },
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Greedy, Heaps & Trie',
            category: 'DSA',
            description: 'Prefix trees, Priority Queues, Interval problems.',
            target_metric: 'Solve 25 problems',
            estimated_weeks: 4,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 2,
        title: 'Phase 2: Production Development Project & Portfolio',
        description: `Build a production-grade project aligned with ${target_role}.`,
        duration_weeks: 6,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'Architect & Deploy Capstone Project',
            category: 'Development',
            description: 'Include Auth, Database Indexing, Caching, Responsive UI, and CI/CD.',
            target_metric: '1 live deployed project with video demo',
            estimated_weeks: 6,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 3,
        title: 'Phase 3: Core CS Deep Dive & Aptitude Speed',
        description: 'Operating Systems (Processes, Threads, Deadlocks), DBMS (ACID, Transactions), and Computer Networks.',
        duration_weeks: 6,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 3,
            title: 'Operating Systems & Concurrency',
            category: 'Core Computer Science',
            description: 'Process scheduling, Virtual Memory, Paging, and Thread Synchronization.',
            target_metric: 'Complete OS interview question checklist',
            estimated_weeks: 3,
            status: 'not_started',
          },
          {
            id: generateUUID(),
            phase_number: 3,
            title: 'Computer Networks & HTTP/Web Protocols',
            category: 'Core Computer Science',
            description: 'OSI Model, TCP vs UDP, DNS, TLS/SSL, REST APIs.',
            target_metric: 'Complete CN question checklist',
            estimated_weeks: 3,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 4,
        title: 'Phase 4: Interview Prep, Mock Tests & Resume Polish',
        description: 'Technical behavioral questions, STAR method, mock coding interviews, and resume review.',
        duration_weeks: 4,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 4,
            title: 'Resume Engineering & Project Deep-Dive',
            category: 'Placement Preparation',
            description: 'Format single-page ATS-friendly resume; prepare explanations for every project line.',
            target_metric: '1 verified ATS-friendly resume',
            estimated_weeks: 2,
            status: 'not_started',
          },
          {
            id: generateUUID(),
            phase_number: 4,
            title: 'Mock Coding Interviews & Speed Tests',
            category: 'Placement Preparation',
            description: 'Simulate 45-minute live coding rounds with a peer or mock platform.',
            target_metric: 'Complete 5 mock interview sessions',
            estimated_weeks: 2,
            status: 'not_started',
          },
        ],
      },
    ];
  } else {
    // 4th Year / Final Year / Graduate: Placement Sprints & High-Yield Revision
    phases = [
      {
        phase_number: 1,
        title: 'Phase 1: High-Yield Company DSA Sprint',
        description: 'Focus exclusively on top frequently asked interview questions and standard patterns.',
        duration_weeks: 4,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 1,
            title: 'Top 75 Interview DSA Patterns Revision',
            category: 'DSA',
            description: 'Two pointers, Trees, Graphs, DP, Intervals, and Binary Search.',
            target_metric: 'Solve 75 selected problems',
            estimated_weeks: 4,
            status: 'in_progress',
          },
        ],
      },
      {
        phase_number: 2,
        title: 'Phase 2: Core CS Rapid Revision & SQL Mastery',
        description: 'Rapid recall of DBMS, OS, Computer Networks, and OOP.',
        duration_weeks: 3,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 2,
            title: 'Core CS Interview Questions Blitz',
            category: 'Core Computer Science',
            description: 'Revise top 100 questions in OS, DBMS, and Networks.',
            target_metric: 'Pass 3 self-assessment quizzes',
            estimated_weeks: 3,
            status: 'not_started',
          },
        ],
      },
      {
        phase_number: 3,
        title: 'Phase 3: Company-Specific Tests & Mock Interviews',
        description: 'Full-length aptitude tests, technical assessments, and HR / behavioral questions.',
        duration_weeks: 3,
        milestones: [
          {
            id: generateUUID(),
            phase_number: 3,
            title: 'Full Assessment Simulations',
            category: 'Placement Preparation',
            description: 'Timed aptitude + coding tests matching target company test patterns.',
            target_metric: 'Complete 6 full-length test simulations',
            estimated_weeks: 3,
            status: 'not_started',
          },
        ],
      },
    ];
  }

  return {
    id: generateUUID(),
    user_id: profile.user_id,
    current_phase: 1,
    phases,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

// --------------------------------------------------------------------------
// 3. ADAPTIVE STUDY PLANNING (WEEKLY ROADMAP TO DAILY TASKS GENERATOR)
// --------------------------------------------------------------------------
export function generateDailyStudyPlanFromRoadmap(params: {
  roadmap: PlacementRoadmap;
  profile: PlacementProfile;
  startDate?: string;
}): Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] {
  const { roadmap, profile, startDate } = params;
  const start = startDate ? new Date(startDate) : new Date();

  const proposedTasks: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>[] = [];

  // Find active phase and milestone
  const currentPhase = roadmap.phases.find((p) => p.phase_number === roadmap.current_phase) || roadmap.phases[0];
  const activeMilestone =
    currentPhase?.milestones.find((m) => m.status === 'in_progress') ||
    currentPhase?.milestones.find((m) => m.status === 'not_started') ||
    currentPhase?.milestones[0];

  const weekdayHours = profile.available_weekday_hours || 2.5;
  const weekendHours = profile.available_weekend_hours || 5.0;
  const preferredDays = profile.preferred_study_days?.length ? profile.preferred_study_days : [0, 1, 2, 3, 4, 5, 6];

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dayOfWeek = d.getDay();
    const dateStr = d.toISOString().split('T')[0];

    if (!preferredDays.includes(dayOfWeek)) continue;

    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const availableMinutes = Math.round((isWeekend ? weekendHours : weekdayHours) * 60);

    // Schedule 1: DSA Practice (60-90 min)
    proposedTasks.push({
      title: `DSA Focus: ${activeMilestone ? activeMilestone.title : 'Problem Solving'}`,
      description: `Solve 2 problems aligned with milestone: "${activeMilestone?.title || 'DSA Mastery'}". Focus on clean code & edge cases.`,
      category: 'DSA',
      date: dateStr,
      start_time: isWeekend ? '10:00' : '18:00',
      end_time: isWeekend ? '11:30' : '19:15',
      estimated_duration: 75,
      priority: 'High',
      status: 'not_started',
      actual_time_spent: 0,
      recurrence: 'none',
      related_skill: activeMilestone?.title || 'Data Structures',
      roadmap_milestone_id: activeMilestone?.id || null,
      subtasks: [
        { id: '1', title: 'Problem 1: Solve on LeetCode without looking at solution', completed: false },
        { id: '2', title: 'Problem 2: Analyze time & space complexity', completed: false },
      ],
    });

    // Schedule 2: On weekends or high available hours, add Development or Core CS
    if (availableMinutes >= 120) {
      const secondCategory = isWeekend ? 'Development' : 'Core Computer Science';
      const secondTitle = isWeekend
        ? `Portfolio Dev: Work on Capstone Project`
        : `Core CS: DBMS & Operating Systems Review`;

      proposedTasks.push({
        title: secondTitle,
        description: isWeekend
          ? 'Implement frontend components, backend endpoints, and write tests.'
          : 'Revise ACID transactions, process synchronization, and indexing.',
        category: secondCategory,
        date: dateStr,
        start_time: isWeekend ? '14:00' : '20:00',
        end_time: isWeekend ? '15:30' : '20:45',
        estimated_duration: isWeekend ? 90 : 45,
        priority: 'Medium',
        status: 'not_started',
        actual_time_spent: 0,
        recurrence: 'none',
        related_skill: secondCategory,
        roadmap_milestone_id: activeMilestone?.id || null,
        subtasks: [
          { id: '1', title: 'Read concept summary or write code module', completed: false },
          { id: '2', title: 'Document key learnings in personal notes', completed: false },
        ],
      });
    }
  }

  return proposedTasks;
}
