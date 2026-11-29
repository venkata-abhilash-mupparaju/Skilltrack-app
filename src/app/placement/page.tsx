'use client';

import React, { useState, useMemo } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { ReadinessAssessmentCard } from '@/components/placement/ReadinessAssessmentCard';
import { SkillGapCard } from '@/components/placement/SkillGapCard';
import { RoadmapPhaseView } from '@/components/placement/RoadmapPhaseView';
import { PlacementProfileModal } from '@/components/placement/PlacementProfileModal';
import { GeneratePlanModal } from '@/components/placement/GeneratePlanModal';
import { useSkillTrackStore } from '@/lib/store';
import {
  evaluatePlacementReadiness,
  generateYearWiseRoadmap,
  generateDailyStudyPlanFromRoadmap,
} from '@/lib/placementIntelligence';
import { PlacementProfile, PlacementRoadmap, DailyTask, SkillGapItem } from '@/types';
import {
  Compass,
  Calendar,
  Sparkles,
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Clock,
  Layers,
  GraduationCap,
} from 'lucide-react';

export default function PlacementPage() {
  const {
    user,
    profile,
    dynamicStreak,
    syncStatus,
    placementProfile,
    placementRoadmap,
    dsaProblems,
    dailyTasks,
    sessionLogs,
    updatePlacementProfile,
    savePlacementRoadmap,
    updateMilestoneStatus,
    addDailyTask,
  } = useSkillTrackStore();

  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [proposedPlan, setProposedPlan] = useState<
    Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>[]
  >([]);

  // Default placement profile if none set yet
  const activeProfile: PlacementProfile = useMemo(() => {
    if (placementProfile) return placementProfile;

    const defaultDate = new Date();
    defaultDate.setMonth(defaultDate.getMonth() + 6);

    return {
      id: 'default_placement_profile',
      user_id: user?.id || 'guest',
      academic_year: '3rd Year',
      current_semester: 5,
      degree_branch: 'B.Tech Computer Science',
      expected_graduation_year: 2026,
      placement_start_date: defaultDate.toISOString().split('T')[0],
      target_role: 'Software Development Engineer',
      preferred_language: 'Java',
      dsa_proficiency: 'Intermediate',
      development_proficiency: 'Beginner',
      aptitude_proficiency: 'Beginner',
      interview_proficiency: 'Beginner',
      available_weekday_hours: 3.0,
      available_weekend_hours: 6.0,
      preferred_study_days: [0, 1, 2, 3, 4, 5, 6],
      target_companies: ['Google', 'Microsoft', 'Amazon', 'Product Startups'],
      target_compensation_range: '12-24 LPA',
      internship_goal: false,
      placement_type: 'Both',
    };
  }, [placementProfile, user]);

  // Active or freshly generated roadmap
  const activeRoadmap: PlacementRoadmap = useMemo(() => {
    if (placementRoadmap && placementRoadmap.phases && placementRoadmap.phases.length > 0) {
      return placementRoadmap;
    }
    const generated = generateYearWiseRoadmap(activeProfile);
    return generated;
  }, [placementRoadmap, activeProfile]);

  // Evaluate readiness from real records
  const assessment = useMemo(() => {
    return evaluatePlacementReadiness({
      profile: activeProfile,
      dsaProblems,
      dailyTasks,
      sessionLogs,
    });
  }, [activeProfile, dsaProblems, dailyTasks, sessionLogs]);

  // Open daily study plan generation modal
  const handleOpenPlanGenerator = () => {
    const tasks = generateDailyStudyPlanFromRoadmap({
      roadmap: activeRoadmap,
      profile: activeProfile,
    });
    setProposedPlan(tasks);
    setIsPlanModalOpen(true);
  };

  // Add gap-closing task
  const handleAddGapTask = (gap: SkillGapItem) => {
    addDailyTask({
      title: `Skill Gap Focus: ${gap.skill}`,
      description: `${gap.explanation}. Recommended action: ${gap.recommended_action}`,
      category: gap.category as any,
      date: new Date().toISOString().split('T')[0],
      estimated_duration: 60,
      priority: 'High',
      status: 'not_started',
      actual_time_spent: 0,
      recurrence: 'none',
      related_skill: gap.skill,
      subtasks: [],
    });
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
            <span>Personalized Placement Planner</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-500/20 text-primary-300 border border-primary-500/30 font-medium">
              Academic Year {activeProfile.academic_year}
            </span>
          </h1>
          <p className="text-xs text-surface-400 mt-0.5">
            Targeting <strong>{activeProfile.target_role}</strong> • Expected Drive:{' '}
            <strong>{activeProfile.placement_start_date}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-surface-800 hover:bg-surface-700 border border-surface-700 text-surface-200 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <GraduationCap className="w-4 h-4 text-primary-400" />
            <span>Edit Academic Profile</span>
          </button>
          <button
            onClick={handleOpenPlanGenerator}
            className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-primary-600/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate Study Plan</span>
          </button>
        </div>
      </div>

      {/* Readiness Assessment & Countdown */}
      <ReadinessAssessmentCard
        assessment={assessment}
        targetRole={activeProfile.target_role}
        onEditProfile={() => setIsProfileModalOpen(true)}
      />

      {/* Skill Gap Analysis */}
      <SkillGapCard gaps={assessment.skill_gaps} onAddGapTask={handleAddGapTask} />

      {/* Phased Roadmap & Milestones */}
      <RoadmapPhaseView
        roadmap={activeRoadmap}
        onUpdateMilestoneStatus={(id, status) => {
          updateMilestoneStatus(id, status);
        }}
        onGeneratePlan={handleOpenPlanGenerator}
      />

      {/* Placement Profile Modal */}
      <PlacementProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        profile={activeProfile}
        onSave={(updates) => {
          updatePlacementProfile(updates);
          const regenerated = generateYearWiseRoadmap({ ...activeProfile, ...updates });
          savePlacementRoadmap(regenerated);
        }}
      />

      {/* Generate Study Plan Modal */}
      <GeneratePlanModal
        isOpen={isPlanModalOpen}
        onClose={() => setIsPlanModalOpen(false)}
        proposedTasks={proposedPlan}
        onConfirm={(tasks) => {
          tasks.forEach((t) => addDailyTask(t));
        }}
      />
    </div>
  );
}
