'use client';

import React, { useState, useEffect } from 'react';
import {
  PlacementProfile,
  AcademicYear,
  TargetRole,
  ProficiencyLevel,
} from '@/types';
import { X, GraduationCap, Calendar, Clock, Target, Briefcase, Code } from 'lucide-react';

interface PlacementProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: PlacementProfile | null;
  onSave: (updates: Partial<PlacementProfile>) => void;
}

const ACADEMIC_YEARS: AcademicYear[] = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];

const TARGET_ROLES: TargetRole[] = [
  'Software Development Engineer',
  'Full Stack Developer',
  'Backend Developer',
  'Frontend Developer',
  'Data Analyst',
  'Machine Learning Engineer',
];

const LANGUAGES = ['Java', 'C++', 'Python', 'JavaScript/TypeScript', 'Go'];
const PROFICIENCIES: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function PlacementProfileModal({
  isOpen,
  onClose,
  profile,
  onSave,
}: PlacementProfileModalProps) {
  const [academicYear, setAcademicYear] = useState<AcademicYear>('3rd Year');
  const [semester, setSemester] = useState(5);
  const [degreeBranch, setDegreeBranch] = useState('B.Tech Computer Science');
  const [gradYear, setGradYear] = useState(2026);
  const [placementDate, setPlacementDate] = useState('');
  const [targetRole, setTargetRole] = useState<TargetRole>('Software Development Engineer');
  const [preferredLanguage, setPreferredLanguage] = useState('Java');
  const [dsaProf, setDsaProf] = useState<ProficiencyLevel>('Intermediate');
  const [devProf, setDevProf] = useState<ProficiencyLevel>('Beginner');
  const [aptProf, setAptProf] = useState<ProficiencyLevel>('Beginner');
  const [interviewProf, setInterviewProf] = useState<ProficiencyLevel>('Beginner');
  const [weekdayHours, setWeekdayHours] = useState(3.0);
  const [weekendHours, setWeekendHours] = useState(6.0);
  const [preferredDays, setPreferredDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [targetCompensation, setTargetCompensation] = useState('12-24 LPA');
  const [internshipGoal, setInternshipGoal] = useState(false);
  const [placementType, setPlacementType] = useState<'Campus' | 'Off-Campus' | 'Both'>('Both');

  useEffect(() => {
    if (profile) {
      setAcademicYear(profile.academic_year || '3rd Year');
      setSemester(profile.current_semester || 5);
      setDegreeBranch(profile.degree_branch || 'B.Tech Computer Science');
      setGradYear(profile.expected_graduation_year || 2026);
      setPlacementDate(profile.placement_start_date || '');
      setTargetRole(profile.target_role || 'Software Development Engineer');
      setPreferredLanguage(profile.preferred_language || 'Java');
      setDsaProf(profile.dsa_proficiency || 'Intermediate');
      setDevProf(profile.development_proficiency || 'Beginner');
      setAptProf(profile.aptitude_proficiency || 'Beginner');
      setInterviewProf(profile.interview_proficiency || 'Beginner');
      setWeekdayHours(profile.available_weekday_hours ?? 3.0);
      setWeekendHours(profile.available_weekend_hours ?? 6.0);
      setPreferredDays(profile.preferred_study_days || [0, 1, 2, 3, 4, 5, 6]);
      setTargetCompensation(profile.target_compensation_range || '12-24 LPA');
      setInternshipGoal(profile.internship_goal ?? false);
      setPlacementType(profile.placement_type || 'Both');
    } else {
      // Default to 6 months from now
      const defaultDate = new Date();
      defaultDate.setMonth(defaultDate.getMonth() + 6);
      setPlacementDate(defaultDate.toISOString().split('T')[0]);
    }
  }, [profile, isOpen]);

  if (!isOpen) return null;

  const toggleDay = (idx: number) => {
    if (preferredDays.includes(idx)) {
      if (preferredDays.length > 1) {
        setPreferredDays(preferredDays.filter((d) => d !== idx));
      }
    } else {
      setPreferredDays([...preferredDays, idx].sort());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      academic_year: academicYear,
      current_semester: Number(semester),
      degree_branch: degreeBranch.trim(),
      expected_graduation_year: Number(gradYear),
      placement_start_date: placementDate,
      target_role: targetRole,
      preferred_language: preferredLanguage,
      dsa_proficiency: dsaProf,
      development_proficiency: devProf,
      aptitude_proficiency: aptProf,
      interview_proficiency: interviewProf,
      available_weekday_hours: Number(weekdayHours),
      available_weekend_hours: Number(weekendHours),
      preferred_study_days: preferredDays,
      target_compensation_range: targetCompensation,
      internship_goal: internshipGoal,
      placement_type: placementType,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="bg-surface-900 border border-surface-700 w-full max-w-xl rounded-2xl p-5 sm:p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-surface-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-primary-600/20 text-primary-400 border border-primary-500/30">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Academic & Placement Profile
              </h2>
              <p className="text-[11px] text-surface-400">
                Personalizes your study roadmap and timeline countdown
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-surface-400 hover:text-white p-1 rounded-lg hover:bg-surface-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Academic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Academic Year</label>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value as AcademicYear)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Graduation Year</label>
              <input
                type="number"
                min="2024"
                max="2032"
                value={gradYear}
                onChange={(e) => setGradYear(Number(e.target.value))}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-surface-300 font-medium mb-1">Degree & Branch</label>
            <input
              type="text"
              value={degreeBranch}
              onChange={(e) => setDegreeBranch(e.target.value)}
              placeholder="e.g., B.Tech Computer Science and Engineering"
              className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
            />
          </div>

          {/* Placement Date & Target Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">
                Expected Placement / Drive Date <span className="text-rose-400">*</span>
              </label>
              <input
                type="date"
                value={placementDate}
                onChange={(e) => setPlacementDate(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
                required
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Target Job Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as TargetRole)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {TARGET_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Preferred Language & Compensation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Primary Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Target Compensation</label>
              <input
                type="text"
                value={targetCompensation}
                onChange={(e) => setTargetCompensation(e.target.value)}
                placeholder="e.g., 10-20 LPA"
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>
          </div>

          {/* Current Proficiencies */}
          <div className="pt-2 border-t border-surface-800">
            <span className="text-xs font-semibold text-white block mb-2">Self-Assessed Proficiency Levels</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-surface-400 text-[11px] mb-1">DSA Level</label>
                <select
                  value={dsaProf}
                  onChange={(e) => setDsaProf(e.target.value as ProficiencyLevel)}
                  className="w-full bg-surface-950 border border-surface-700 rounded-lg p-1.5 text-white text-xs"
                >
                  {PROFICIENCIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-surface-400 text-[11px] mb-1">Dev / Projects</label>
                <select
                  value={devProf}
                  onChange={(e) => setDevProf(e.target.value as ProficiencyLevel)}
                  className="w-full bg-surface-950 border border-surface-700 rounded-lg p-1.5 text-white text-xs"
                >
                  {PROFICIENCIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-surface-400 text-[11px] mb-1">Aptitude</label>
                <select
                  value={aptProf}
                  onChange={(e) => setAptProf(e.target.value as ProficiencyLevel)}
                  className="w-full bg-surface-950 border border-surface-700 rounded-lg p-1.5 text-white text-xs"
                >
                  {PROFICIENCIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-surface-400 text-[11px] mb-1">Interviews</label>
                <select
                  value={interviewProf}
                  onChange={(e) => setInterviewProf(e.target.value as ProficiencyLevel)}
                  className="w-full bg-surface-950 border border-surface-700 rounded-lg p-1.5 text-white text-xs"
                >
                  {PROFICIENCIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Available Study Hours */}
          <div className="pt-2 border-t border-surface-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-surface-300 font-medium mb-1">Weekday Available Hours / Day</label>
              <input
                type="number"
                min="0.5"
                max="12"
                step="0.5"
                value={weekdayHours}
                onChange={(e) => setWeekdayHours(Number(e.target.value))}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>

            <div>
              <label className="block text-surface-300 font-medium mb-1">Weekend Available Hours / Day</label>
              <input
                type="number"
                min="1"
                max="16"
                step="0.5"
                value={weekendHours}
                onChange={(e) => setWeekendHours(Number(e.target.value))}
                className="w-full bg-surface-950 border border-surface-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary-500 text-xs"
              />
            </div>
          </div>

          {/* Preferred Study Days */}
          <div>
            <label className="block text-surface-300 font-medium mb-1.5">Preferred Study Days</label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DAYS.map((dayName, idx) => (
                <button
                  key={dayName}
                  type="button"
                  onClick={() => toggleDay(idx)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                    preferredDays.includes(idx)
                      ? 'bg-primary-600 border-primary-500 text-white shadow-sm'
                      : 'bg-surface-950 border-surface-800 text-surface-400 hover:text-white'
                  }`}
                >
                  {dayName}
                </button>
              ))}
            </div>
          </div>

          {/* Modal Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-surface-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-surface-300 hover:text-white hover:bg-surface-800 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-xs font-semibold shadow-md shadow-primary-600/30"
            >
              Save Profile & Update Roadmap
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
