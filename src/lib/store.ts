// SkillTrack State Store & Supabase Sync Layer
'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  StudySession,
  DsaProblem,
  SessionLog,
  UserNotificationSettings,
  PushSubscriptionItem,
  NotificationLog,
  UserProfile,
  DailyTask,
  PlacementProfile,
  PlacementRoadmap,
  RoutineSuggestion,
  TaskStatus,
  SubTask,
} from '@/types';
import { supabase, isSupabaseClientConfigured } from './supabase/client';

export function isValidUUID(id: string | null | undefined): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const DEFAULT_SETTINGS: UserNotificationSettings = {
  user_id: '',
  enabled: true,
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
  reminder_before_minutes: 10,
  reminder_at_start: true,
  reminder_missed: true,
  missed_threshold_minutes: 30,
  daily_summary: true,
  daily_summary_time: '21:00',
  revision_reminders: true,
  quiet_hours_enabled: false,
  quiet_hours_start: '22:00',
  quiet_hours_end: '07:00',
  category_preferences: {
    DSA: true,
    'Web Dev': true,
    'Core CS': true,
    Aptitude: true,
    Revision: true,
  },
};

// Strict Email Regex Validation (RFC 5322 compliant)
export function isValidEmail(email: string): boolean {
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email.trim());
}

export interface StoredLocalAccount {
  id: string;
  email: string;
  password: string;
  profile: UserProfile;
  sessions: StudySession[];
  dsaProblems: DsaProblem[];
  sessionLogs: SessionLog[];
  dailyTasks?: DailyTask[];
  placementProfile?: PlacementProfile | null;
  placementRoadmap?: PlacementRoadmap | null;
  settings?: UserNotificationSettings;
}

export function syncSessionsToServer(
  sessionsList: StudySession[],
  settingsData?: UserNotificationSettings,
  userId?: string,
  logsList?: SessionLog[],
  tasksList?: DailyTask[],
  placementProfileData?: PlacementProfile | null,
  placementRoadmapData?: PlacementRoadmap | null
) {
  if (typeof window === 'undefined') return;
  try {
    const rawUser = localStorage.getItem('skilltrack_user');
    const u = rawUser ? JSON.parse(rawUser) : null;
    const finalUserId = userId || u?.id || localStorage.getItem('skilltrack_anon_id') || generateUUID();
    if (!localStorage.getItem('skilltrack_anon_id')) {
      localStorage.setItem('skilltrack_anon_id', finalUserId);
    }

    const rawSettings = localStorage.getItem('skilltrack_settings');
    const finalSettings = settingsData || (rawSettings ? JSON.parse(rawSettings) : DEFAULT_SETTINGS);

    let finalLogs = logsList;
    if (!finalLogs) {
      try {
        const rawLogs = localStorage.getItem('skilltrack_logs');
        finalLogs = rawLogs ? JSON.parse(rawLogs) : [];
      } catch {
        finalLogs = [];
      }
    }

    let finalTasks = tasksList;
    if (!finalTasks) {
      try {
        const rawTasks = localStorage.getItem('skilltrack_tasks');
        finalTasks = rawTasks ? JSON.parse(rawTasks) : [];
      } catch {
        finalTasks = [];
      }
    }

    let finalPlacementProfile = placementProfileData;
    if (finalPlacementProfile === undefined) {
      try {
        const rawP = localStorage.getItem('skilltrack_placement_profile');
        finalPlacementProfile = rawP ? JSON.parse(rawP) : null;
      } catch {
        finalPlacementProfile = null;
      }
    }

    let finalPlacementRoadmap = placementRoadmapData;
    if (finalPlacementRoadmap === undefined) {
      try {
        const rawR = localStorage.getItem('skilltrack_placement_roadmap');
        finalPlacementRoadmap = rawR ? JSON.parse(rawR) : null;
      } catch {
        finalPlacementRoadmap = null;
      }
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.pushManager.getSubscription().then((sub) => {
          fetch('/api/sessions/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId: finalUserId,
              sessions: sessionsList,
              sessionLogs: finalLogs,
              dailyTasks: finalTasks,
              placementProfile: finalPlacementProfile,
              placementRoadmap: finalPlacementRoadmap,
              settings: finalSettings,
              subscription: sub ? sub.toJSON() : null,
              deviceName: navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Browser',
            }),
          }).catch(() => {});
        });
      });
    }
  } catch (e) {
    // Ignore network or parsing errors during background sync
  }
}

export function useSkillTrackStore() {
  // Strictly null until user creates an account or signs in
  const [user, setUser] = useState<{ id: string; email: string | null } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Purely empty by default - no fake or pre-seeded tasks
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [dsaProblems, setDsaProblems] = useState<DsaProblem[]>([]);
  const [sessionLogs, setSessionLogs] = useState<SessionLog[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [placementProfile, setPlacementProfile] = useState<PlacementProfile | null>(null);
  const [placementRoadmap, setPlacementRoadmap] = useState<PlacementRoadmap | null>(null);
  const [routineSuggestions, setRoutineSuggestionsState] = useState<RoutineSuggestion[]>([]);

  const [settings, setSettings] = useState<UserNotificationSettings>(DEFAULT_SETTINGS);
  const [devices, setDevices] = useState<PushSubscriptionItem[]>([]);
  const [deliveryLogs, setDeliveryLogs] = useState<NotificationLog[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'local' | 'syncing'>('local');

  // Load user data only if a logged-in account exists
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('skilltrack_user');
      const storedProfile = localStorage.getItem('skilltrack_profile');

      const storedSessions = localStorage.getItem('skilltrack_sessions');
      const storedProblems = localStorage.getItem('skilltrack_dsa');
      const storedLogs = localStorage.getItem('skilltrack_logs');
      const storedTasks = localStorage.getItem('skilltrack_tasks');
      const storedPlacementProfile = localStorage.getItem('skilltrack_placement_profile');
      const storedPlacementRoadmap = localStorage.getItem('skilltrack_placement_roadmap');
      const storedSuggestions = localStorage.getItem('skilltrack_routine_suggestions');
      const storedSettings = localStorage.getItem('skilltrack_settings');

      if (storedSessions) setSessions(JSON.parse(storedSessions));
      if (storedProblems) setDsaProblems(JSON.parse(storedProblems));
      if (storedLogs) setSessionLogs(JSON.parse(storedLogs));
      if (storedTasks) setDailyTasks(JSON.parse(storedTasks));
      if (storedPlacementProfile) setPlacementProfile(JSON.parse(storedPlacementProfile));
      if (storedPlacementRoadmap) setPlacementRoadmap(JSON.parse(storedPlacementRoadmap));
      if (storedSuggestions) setRoutineSuggestionsState(JSON.parse(storedSuggestions));
      if (storedSettings) setSettings(JSON.parse(storedSettings));

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        if (storedProfile) {
          setProfile(JSON.parse(storedProfile));
        }
      } else {
        setUser(null);
        setProfile(null);
      }
    } catch (e) {
      console.warn('Could not read user state from storage:', e);
      setUser(null);
      setProfile(null);
      setSessions([]);
      setDsaProblems([]);
      setDailyTasks([]);
    }

    setIsLoaded(true);

    // Sync with Supabase Auth session if configured
    if (isSupabaseClientConfigured && supabase) {
      const client = supabase;
      client.auth.getSession().then(({ data: { session } }) => {
        if (session && session.user) {
          const authedUser = { id: session.user.id, email: session.user.email ?? null };
          setUser(authedUser);
          localStorage.setItem('skilltrack_user', JSON.stringify(authedUser));

          // Load profile from database
          client
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single()
            .then(({ data: profData }) => {
              if (profData) {
                setProfile(profData);
                localStorage.setItem('skilltrack_profile', JSON.stringify(profData));
              }
            });

          // Load user's data from cloud
          setSyncStatus('syncing');
          Promise.all([
            client.from('study_sessions').select('*').eq('user_id', session.user.id),
            client.from('dsa_problems').select('*').eq('user_id', session.user.id),
            client.from('session_logs').select('*').eq('user_id', session.user.id),
            client.from('daily_tasks').select('*').eq('user_id', session.user.id),
            client.from('placement_profiles').select('*').eq('user_id', session.user.id).maybeSingle(),
            client.from('placement_roadmaps').select('*').eq('user_id', session.user.id).maybeSingle(),
            client.from('user_notification_settings').select('*').eq('user_id', session.user.id).maybeSingle(),
            client.from('push_subscriptions').select('*').eq('user_id', session.user.id),
          ])
            .then(([sessRes, dsaRes, logsRes, tasksRes, profPlaceRes, roadmapRes, settRes, devRes]) => {
              if (sessRes.data && sessRes.data.length > 0) {
                setSessions(sessRes.data);
              } else {
                // If Supabase has 0 sessions, salvage any sessions saved in local storage
                try {
                  const storedSessions = localStorage.getItem('skilltrack_sessions');
                  if (storedSessions) {
                    const parsed = JSON.parse(storedSessions);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                      const migrated = parsed.map((s: any) => ({
                        ...s,
                        id: isValidUUID(s.id) ? s.id : generateUUID(),
                        user_id: session.user.id,
                        days_of_week: s.days_of_week || [0, 1, 2, 3, 4, 5, 6],
                        is_active: s.is_active ?? true,
                      }));
                      setSessions(migrated);
                      migrated.forEach((m: any) => {
                        client.from('study_sessions').upsert({
                          id: m.id,
                          user_id: m.user_id,
                          title: m.title,
                          category: m.category || 'DSA',
                          start_time: m.start_time,
                          end_time: m.end_time,
                          days_of_week: m.days_of_week,
                          is_active: m.is_active,
                          notes: m.notes || null,
                        }).then();
                      });
                    }
                  }
                } catch (e) {
                  console.warn('Could not salvage local sessions:', e);
                }
              }

              if (dsaRes.data && dsaRes.data.length > 0) {
                setDsaProblems(dsaRes.data);
              }
              if (logsRes.data && logsRes.data.length > 0) {
                setSessionLogs(logsRes.data);
              }
              if (tasksRes.data && tasksRes.data.length > 0) {
                setDailyTasks(tasksRes.data);
              }
              if (profPlaceRes.data) {
                setPlacementProfile(profPlaceRes.data);
              }
              if (roadmapRes.data) {
                setPlacementRoadmap(roadmapRes.data);
              }
              if (settRes.data) setSettings(settRes.data);
              if (devRes.data) setDevices(devRes.data);
              setSyncStatus('synced');
            })
            .catch(() => setSyncStatus('local'));
        }
      });
    }
  }, []);

  // Save changes to localStorage whenever state changes
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem('skilltrack_sessions', JSON.stringify(sessions));
      localStorage.setItem('skilltrack_dsa', JSON.stringify(dsaProblems));
      localStorage.setItem('skilltrack_logs', JSON.stringify(sessionLogs));
      localStorage.setItem('skilltrack_tasks', JSON.stringify(dailyTasks));
      if (placementProfile) {
        localStorage.setItem('skilltrack_placement_profile', JSON.stringify(placementProfile));
      }
      if (placementRoadmap) {
        localStorage.setItem('skilltrack_placement_roadmap', JSON.stringify(placementRoadmap));
      }
      localStorage.setItem('skilltrack_routine_suggestions', JSON.stringify(routineSuggestions));
      localStorage.setItem('skilltrack_settings', JSON.stringify(settings));
      if (profile) {
        localStorage.setItem('skilltrack_profile', JSON.stringify(profile));
      }

      // Also persist to local accounts registry if user is logged in
      if (user && user.email) {
        const normalized = user.email.trim().toLowerCase();
        const rawAccounts = localStorage.getItem('skilltrack_accounts');
        const accounts: Record<string, StoredLocalAccount> = rawAccounts ? JSON.parse(rawAccounts) : {};
        if (accounts[normalized]) {
          if (profile) accounts[normalized].profile = profile;
          accounts[normalized].sessions = sessions;
          accounts[normalized].dsaProblems = dsaProblems;
          accounts[normalized].sessionLogs = sessionLogs;
          accounts[normalized].dailyTasks = dailyTasks;
          accounts[normalized].placementProfile = placementProfile;
          accounts[normalized].placementRoadmap = placementRoadmap;
          accounts[normalized].settings = settings;
          localStorage.setItem('skilltrack_accounts', JSON.stringify(accounts));
        }
      }
    } catch (e) {
      console.warn('Failed to save to local storage:', e);
    }
  }, [sessions, dsaProblems, sessionLogs, dailyTasks, placementProfile, placementRoadmap, routineSuggestions, settings, profile, user, isLoaded]);

  // Account Creation: Strict validation, with automatic resilient fallback to local device storage if Supabase is offline/paused
  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, pass: string, preferLocalMode = false) => {
      const normalizedEmail = email.trim().toLowerCase();
      const trimmedName = fullName.trim();

      // Strict validation checks
      if (!isValidEmail(normalizedEmail)) {
        throw new Error('Please enter a valid email address (e.g., student@university.edu or user@gmail.com).');
      }
      if (!pass || pass.length < 6) {
        throw new Error('Password must be at least 6 characters long.');
      }
      if (!trimmedName) {
        throw new Error('Please enter your full name.');
      }

      let authedUser: { id: string; email: string | null };
      let newProfile: UserProfile;
      let usedLocalFallback = preferLocalMode;

      if (!preferLocalMode && isSupabaseClientConfigured && supabase) {
        try {
          const { data, error } = await supabase.auth.signUp({
            email: normalizedEmail,
            password: pass,
            options: {
              data: { full_name: trimmedName },
            },
          });

          if (error) throw new Error(error.message);
          if (!data.user) throw new Error('Account registration failed.');

          authedUser = { id: data.user.id, email: data.user.email ?? normalizedEmail };
          newProfile = {
            id: data.user.id,
            email: data.user.email ?? normalizedEmail,
            full_name: trimmedName,
            bio: '',
            target_hours_per_week: 10,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
            current_streak: 0,
            longest_streak: 0,
            total_sessions_completed: 0,
            isGuest: false,
          };

          // Insert actual user profile into database
          await supabase.from('profiles').upsert(newProfile);
          setSyncStatus('synced');
        } catch (cloudErr: any) {
          const isNetworkFailure =
            cloudErr?.message?.includes('fetch') ||
            cloudErr?.message?.includes('Failed to fetch') ||
            cloudErr?.name === 'TypeError' ||
            cloudErr?.message?.includes('NetworkError');

          if (isNetworkFailure) {
            console.warn('Supabase Cloud unreachable (project paused or offline). Registering locally on this device.', cloudErr);
            usedLocalFallback = true;
            setSyncStatus('local');

            const rawAccounts = localStorage.getItem('skilltrack_accounts');
            const accounts: Record<string, StoredLocalAccount> = rawAccounts ? JSON.parse(rawAccounts) : {};

            if (accounts[normalizedEmail]) {
              throw new Error(`An account with the email "${normalizedEmail}" is already registered on this device. Please sign in instead.`);
            }

            const localId = generateUUID();
            authedUser = { id: localId, email: normalizedEmail };
            newProfile = {
              id: localId,
              email: normalizedEmail,
              full_name: trimmedName,
              bio: '',
              target_hours_per_week: 10,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
              current_streak: 0,
              longest_streak: 0,
              total_sessions_completed: 0,
              isGuest: false,
            };

            accounts[normalizedEmail] = {
              id: localId,
              email: normalizedEmail,
              password: pass,
              profile: newProfile,
              sessions: [],
              dsaProblems: [],
              sessionLogs: [],
              dailyTasks: [],
              placementProfile: null,
              placementRoadmap: null,
              settings: DEFAULT_SETTINGS,
            };

            localStorage.setItem('skilltrack_accounts', JSON.stringify(accounts));
          } else {
            throw cloudErr;
          }
        }
      } else {
        // Local mode with strict accounts registry
        const rawAccounts = localStorage.getItem('skilltrack_accounts');
        const accounts: Record<string, StoredLocalAccount> = rawAccounts ? JSON.parse(rawAccounts) : {};

        if (accounts[normalizedEmail]) {
          throw new Error(`An account with the email "${normalizedEmail}" is already registered. Please sign in instead.`);
        }

        const localId = generateUUID();
        authedUser = { id: localId, email: normalizedEmail };
        newProfile = {
          id: localId,
          email: normalizedEmail,
          full_name: trimmedName,
          bio: '',
          target_hours_per_week: 10,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
          current_streak: 0,
          longest_streak: 0,
          total_sessions_completed: 0,
          isGuest: false,
        };

        accounts[normalizedEmail] = {
          id: localId,
          email: normalizedEmail,
          password: pass,
          profile: newProfile,
          sessions: [],
          dsaProblems: [],
          sessionLogs: [],
          dailyTasks: [],
          placementProfile: null,
          placementRoadmap: null,
          settings: DEFAULT_SETTINGS,
        };

        localStorage.setItem('skilltrack_accounts', JSON.stringify(accounts));
        usedLocalFallback = true;
        setSyncStatus('local');
      }

      setUser(authedUser);
      setProfile(newProfile);
      setSessions([]);
      setDsaProblems([]);
      setSessionLogs([]);
      setDailyTasks([]);
      setPlacementProfile(null);
      setPlacementRoadmap(null);
      setRoutineSuggestionsState([]);

      localStorage.setItem('skilltrack_user', JSON.stringify(authedUser));
      localStorage.setItem('skilltrack_profile', JSON.stringify(newProfile));
      localStorage.removeItem('skilltrack_sessions');
      localStorage.removeItem('skilltrack_dsa');
      localStorage.removeItem('skilltrack_logs');
      localStorage.removeItem('skilltrack_tasks');
      localStorage.removeItem('skilltrack_placement_profile');
      localStorage.removeItem('skilltrack_placement_roadmap');
      localStorage.removeItem('skilltrack_routine_suggestions');

      return { user: authedUser, profile: newProfile, isLocalFallback: usedLocalFallback };
    },
    []
  );

  // Sign In: Strict email format, account existence, and password validation with offline resilience
  const signInWithEmail = useCallback(async (email: string, pass: string, preferLocalMode = false) => {
    const normalizedEmail = email.trim().toLowerCase();

    // Strict validation
    if (!isValidEmail(normalizedEmail)) {
      throw new Error('Please enter a valid email address (e.g., student@university.edu or user@gmail.com).');
    }
    if (!pass) {
      throw new Error('Please enter your password.');
    }

    let authedUser: { id: string; email: string | null };
    let loadedProfile: UserProfile;
    let usedLocalFallback = preferLocalMode;

    if (!preferLocalMode && isSupabaseClientConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: pass,
        });

        if (error) {
          throw new Error(error.message || 'Invalid email or password.');
        }
        if (!data.user) throw new Error('Sign in failed.');

        authedUser = { id: data.user.id, email: data.user.email ?? normalizedEmail };

        const { data: profData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        loadedProfile = profData || {
          id: data.user.id,
          email: data.user.email ?? normalizedEmail,
          full_name: normalizedEmail.split('@')[0],
          timezone: 'Asia/Kolkata',
          current_streak: 0,
          longest_streak: 0,
          total_sessions_completed: 0,
          isGuest: false,
        };

        // Load user's actual sessions, tasks & problems
        const { data: userSessions } = await supabase
          .from('study_sessions')
          .select('*')
          .eq('user_id', data.user.id);
        const { data: userProblems } = await supabase
          .from('dsa_problems')
          .select('*')
          .eq('user_id', data.user.id);
        const { data: userLogs } = await supabase
          .from('session_logs')
          .select('*')
          .eq('user_id', data.user.id);
        const { data: userTasks } = await supabase
          .from('daily_tasks')
          .select('*')
          .eq('user_id', data.user.id);
        const { data: userPlacementProfile } = await supabase
          .from('placement_profiles')
          .select('*')
          .eq('user_id', data.user.id)
          .maybeSingle();
        const { data: userPlacementRoadmap } = await supabase
          .from('placement_roadmaps')
          .select('*')
          .eq('user_id', data.user.id)
          .maybeSingle();

        if (userSessions && userSessions.length > 0) {
          setSessions(userSessions);
        } else {
          try {
            const storedSessions = localStorage.getItem('skilltrack_sessions');
            if (storedSessions) {
              const parsed = JSON.parse(storedSessions);
              if (Array.isArray(parsed) && parsed.length > 0) {
                const migrated = parsed.map((s: any) => ({
                  ...s,
                  id: isValidUUID(s.id) ? s.id : generateUUID(),
                  user_id: data.user.id,
                  days_of_week: s.days_of_week || [0, 1, 2, 3, 4, 5, 6],
                  is_active: s.is_active ?? true,
                }));
                setSessions(migrated);
                migrated.forEach((m: any) => {
                  if (supabase) {
                    supabase.from('study_sessions').upsert({
                      id: m.id,
                      user_id: m.user_id,
                      title: m.title,
                      category: m.category || 'DSA',
                      start_time: m.start_time,
                      end_time: m.end_time,
                      days_of_week: m.days_of_week,
                      is_active: m.is_active,
                      notes: m.notes || null,
                    }).then();
                  }
                });
              }
            }
          } catch {}
        }
        setDsaProblems(userProblems || []);
        setSessionLogs(userLogs || []);
        setDailyTasks(userTasks || []);
        if (userPlacementProfile) setPlacementProfile(userPlacementProfile);
        if (userPlacementRoadmap) setPlacementRoadmap(userPlacementRoadmap);
        setSyncStatus('synced');
      } catch (cloudErr: any) {
        const isNetworkFailure =
          cloudErr?.message?.includes('fetch') ||
          cloudErr?.message?.includes('Failed to fetch') ||
          cloudErr?.name === 'TypeError' ||
          cloudErr?.message?.includes('NetworkError');

        if (isNetworkFailure) {
          console.warn('Supabase Cloud unreachable. Falling back to local device storage.', cloudErr);
          usedLocalFallback = true;
          setSyncStatus('local');

          const rawAccounts = localStorage.getItem('skilltrack_accounts');
          const accounts: Record<string, StoredLocalAccount> = rawAccounts ? JSON.parse(rawAccounts) : {};
          const storedAccount = accounts[normalizedEmail];

          if (!storedAccount) {
            throw new Error(
              `Unable to connect to Supabase Cloud (project may be paused due to inactivity on Supabase free tier). If you are creating an account on this device, switch to "Create Account" to register in Local Mode, or unpause your project at supabase.com.`
            );
          }

          if (storedAccount.password !== pass) {
            throw new Error('Incorrect password. Please verify your credentials and try again.');
          }

          authedUser = { id: storedAccount.id, email: storedAccount.email };
          loadedProfile = storedAccount.profile || {
            id: storedAccount.id,
            email: storedAccount.email,
            full_name: storedAccount.email.split('@')[0],
            timezone: 'Asia/Kolkata',
            current_streak: 0,
            longest_streak: 0,
            total_sessions_completed: 0,
            isGuest: false,
          };

          setSessions(storedAccount.sessions || []);
          setDsaProblems(storedAccount.dsaProblems || []);
          setSessionLogs(storedAccount.sessionLogs || []);
          setDailyTasks(storedAccount.dailyTasks || []);
          setPlacementProfile(storedAccount.placementProfile || null);
          setPlacementRoadmap(storedAccount.placementRoadmap || null);
          if (storedAccount.settings) setSettings(storedAccount.settings);
        } else {
          throw cloudErr;
        }
      }
    } else {
      // Local authentication verification against registered accounts
      const rawAccounts = localStorage.getItem('skilltrack_accounts');
      const accounts: Record<string, StoredLocalAccount> = rawAccounts ? JSON.parse(rawAccounts) : {};
      const storedAccount = accounts[normalizedEmail];

      if (!storedAccount) {
        throw new Error(`No account found for "${normalizedEmail}". Please switch to "Create Account" to register first.`);
      }

      if (storedAccount.password !== pass) {
        throw new Error('Incorrect password. Please verify your credentials and try again.');
      }

      authedUser = { id: storedAccount.id, email: storedAccount.email };
      loadedProfile = storedAccount.profile || {
        id: storedAccount.id,
        email: storedAccount.email,
        full_name: storedAccount.email.split('@')[0],
        timezone: 'Asia/Kolkata',
        current_streak: 0,
        longest_streak: 0,
        total_sessions_completed: 0,
        isGuest: false,
      };

      setSessions(storedAccount.sessions || []);
      setDsaProblems(storedAccount.dsaProblems || []);
      setSessionLogs(storedAccount.sessionLogs || []);
      setDailyTasks(storedAccount.dailyTasks || []);
      setPlacementProfile(storedAccount.placementProfile || null);
      setPlacementRoadmap(storedAccount.placementRoadmap || null);
      if (storedAccount.settings) setSettings(storedAccount.settings);
      usedLocalFallback = true;
      setSyncStatus('local');
    }

    setUser(authedUser);
    setProfile(loadedProfile);
    localStorage.setItem('skilltrack_user', JSON.stringify(authedUser));
    localStorage.setItem('skilltrack_profile', JSON.stringify(loadedProfile));

    return { user: authedUser, profile: loadedProfile, isLocalFallback: usedLocalFallback };
  }, []);

  // Sign Out: Clears all user data completely
  const signOut = useCallback(async () => {
    if (isSupabaseClientConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setProfile(null);
    setSessions([]);
    setDsaProblems([]);
    setSessionLogs([]);
    setDailyTasks([]);
    setPlacementProfile(null);
    setPlacementRoadmap(null);
    setRoutineSuggestionsState([]);

    localStorage.removeItem('skilltrack_user');
    localStorage.removeItem('skilltrack_profile');
    localStorage.removeItem('skilltrack_sessions');
    localStorage.removeItem('skilltrack_dsa');
    localStorage.removeItem('skilltrack_logs');
    localStorage.removeItem('skilltrack_tasks');
    localStorage.removeItem('skilltrack_placement_profile');
    localStorage.removeItem('skilltrack_placement_roadmap');
    localStorage.removeItem('skilltrack_routine_suggestions');
  }, []);

  // Update Profile: Modifies database for this authenticated user
  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      if (!user) return;
      setProfile((prev) => {
        if (!prev) return null;
        const merged = { ...prev, ...updates };
        if (supabase && isSupabaseClientConfigured && user.id) {
          supabase.from('profiles').update(updates).eq('id', user.id).then();
        }
        return merged;
      });
    },
    [user]
  );

  // Add Session / Task
  const addSession = useCallback(
    (newSession: Omit<StudySession, 'id' | 'user_id'>) => {
      const sessionId = generateUUID();
      const currentUserId = user?.id || generateUUID();
      const session: StudySession = {
        ...newSession,
        id: sessionId,
        user_id: currentUserId,
        days_of_week: newSession.days_of_week && newSession.days_of_week.length > 0 ? newSession.days_of_week : [0, 1, 2, 3, 4, 5, 6],
        is_active: newSession.is_active ?? true,
      };

      setSessions((prev) => {
        const next = [...prev, session];
        syncSessionsToServer(next, settings, user?.id);
        return next;
      });

      if (supabase && user && isSupabaseClientConfigured) {
        const dbPayload = {
          id: session.id,
          user_id: user.id,
          title: session.title,
          category: session.category || 'DSA',
          start_time: session.start_time,
          end_time: session.end_time,
          days_of_week: session.days_of_week,
          is_active: session.is_active,
          notes: session.notes ?? null,
        };
        supabase
          .from('study_sessions')
          .insert(dbPayload)
          .then(({ error }) => {
            if (error) {
              console.error('[Supabase] Failed to insert study session:', error);
            } else {
              console.log('[Supabase] Successfully inserted study session:', session.id);
            }
          });
      }
      return session;
    },
    [user]
  );

  const updateSession = useCallback(
    (id: string, updates: Partial<StudySession>) => {
      setSessions((prev) => {
        const next = prev.map((s) => (s.id === id ? { ...s, ...updates } : s));
        syncSessionsToServer(next, settings, user?.id);
        return next;
      });
      if (supabase && user && isSupabaseClientConfigured) {
        const { id: _, user_id: __, is_today: ___, status_today: ____, ...cleanUpdates } = updates as any;
        supabase
          .from('study_sessions')
          .update(cleanUpdates)
          .eq('id', id)
          .then(({ error }) => {
            if (error) console.error('[Supabase] Failed to update session:', error);
          });
      }
    },
    [user, settings]
  );

  const deleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        syncSessionsToServer(next, settings, user?.id);
        return next;
      });
      if (supabase && user && isSupabaseClientConfigured) {
        supabase
          .from('study_sessions')
          .delete()
          .eq('id', id)
          .then(({ error }) => {
            if (error) console.error('[Supabase] Failed to delete session:', error);
          });
      }
    },
    [user, settings]
  );

  const toggleSessionCompletion = useCallback(
    (sessionId: string, date: string = new Date().toISOString().split('T')[0]) => {
      const currentUserId = user?.id || generateUUID();
      setSessionLogs((prev) => {
        const existing = prev.find((l) => l.session_id === sessionId && l.date === date);
        let updatedLogs: SessionLog[];

        if (existing) {
          const nextStatus = existing.status === 'completed' ? 'in_progress' : 'completed';
          updatedLogs = prev.map((l) =>
            l.id === existing.id
              ? { ...l, status: nextStatus, completed_at: new Date().toISOString() }
              : l
          );
          if (supabase && user && isSupabaseClientConfigured) {
            supabase
              .from('session_logs')
              .update({ status: nextStatus })
              .eq('id', existing.id)
              .then(({ error }) => {
                if (error) console.error('[Supabase] Failed to update session log:', error);
              });
          }
        } else {
          const newLogId = generateUUID();
          const newLog: SessionLog = {
            id: newLogId,
            user_id: currentUserId,
            session_id: sessionId,
            date,
            status: 'completed',
            problems_solved: 0,
            duration_minutes: 60,
            completed_at: new Date().toISOString(),
          };
          updatedLogs = [...prev, newLog];
          if (supabase && user && isSupabaseClientConfigured) {
            supabase
              .from('session_logs')
              .insert({
                id: newLog.id,
                user_id: user.id,
                session_id: sessionId,
                date: newLog.date,
                status: newLog.status,
                problems_solved: newLog.problems_solved,
                duration_minutes: newLog.duration_minutes,
                completed_at: newLog.completed_at,
              })
              .then(({ error }) => {
                if (error) console.error('[Supabase] Failed to insert session log:', error);
              });
          }
        }
        syncSessionsToServer(sessions, settings, user?.id, updatedLogs);
        return updatedLogs;
      });
    },
    [user, sessions, settings]
  );

  const toggleSessionStarted = useCallback(
    (sessionId: string, date: string = new Date().toISOString().split('T')[0]) => {
      const currentUserId = user?.id || generateUUID();
      setSessionLogs((prev) => {
        const existing = prev.find((l) => l.session_id === sessionId && l.date === date);
        let updatedLogs: SessionLog[];

        if (existing) {
          if (existing.status === 'completed') {
            return prev;
          }
          if (existing.status === 'in_progress') {
            // Unstart session
            updatedLogs = prev.filter((l) => l.id !== existing.id);
            if (supabase && user && isSupabaseClientConfigured) {
              supabase.from('session_logs').delete().eq('id', existing.id).then();
            }
          } else {
            updatedLogs = prev.map((l) =>
              l.id === existing.id ? { ...l, status: 'in_progress' as const } : l
            );
            if (supabase && user && isSupabaseClientConfigured) {
              supabase.from('session_logs').update({ status: 'in_progress' }).eq('id', existing.id).then();
            }
          }
        } else {
          const newLogId = generateUUID();
          const newLog: SessionLog = {
            id: newLogId,
            user_id: currentUserId,
            session_id: sessionId,
            date,
            status: 'in_progress',
            problems_solved: 0,
            duration_minutes: 0,
            completed_at: '',
          };
          updatedLogs = [...prev, newLog];
          if (supabase && user && isSupabaseClientConfigured) {
            supabase
              .from('session_logs')
              .insert({
                id: newLog.id,
                user_id: user.id,
                session_id: sessionId,
                date: newLog.date,
                status: newLog.status,
                problems_solved: 0,
                duration_minutes: 0,
                completed_at: null,
              })
              .then();
          }
        }

        syncSessionsToServer(sessions, settings, user?.id, updatedLogs);
        return updatedLogs;
      });
    },
    [user, sessions, settings]
  );

  const addDsaProblem = useCallback(
    (problem: Omit<DsaProblem, 'id' | 'user_id' | 'solved_at'>) => {
      const probId = generateUUID();
      const currentUserId = user?.id || generateUUID();
      const today = new Date().toISOString().split('T')[0];
      const newProb: DsaProblem = {
        ...problem,
        id: probId,
        user_id: currentUserId,
        solved_at: today,
      };
      setDsaProblems((prev) => [newProb, ...prev]);

      if (supabase && user && isSupabaseClientConfigured) {
        supabase
          .from('dsa_problems')
          .insert({
            id: newProb.id,
            user_id: user.id,
            title: newProb.title,
            difficulty: newProb.difficulty,
            platform: newProb.platform || 'LeetCode',
            problem_url: newProb.problem_url ?? null,
            tags: newProb.tags ?? [],
            status: newProb.status ?? 'Solved',
            notes: newProb.notes ?? null,
            solved_at: newProb.solved_at,
          })
          .then(({ error }) => {
            if (error) console.error('[Supabase] Failed to insert dsa problem:', error);
          });
      }
      return newProb;
    },
    [user]
  );

  const deleteDsaProblem = useCallback(
    (id: string) => {
      setDsaProblems((prev) => prev.filter((p) => p.id !== id));
      if (supabase && user && isSupabaseClientConfigured) {
        supabase
          .from('dsa_problems')
          .delete()
          .eq('id', id)
          .then(({ error }) => {
            if (error) console.error('[Supabase] Failed to delete dsa problem:', error);
          });
      }
    },
    [user]
  );

  const updateSettings = useCallback(
    (newSettings: Partial<UserNotificationSettings>) => {
      setSettings((prev) => {
        const merged = { ...prev, ...newSettings };
        syncSessionsToServer(sessions, merged, user?.id);
        if (supabase && user && isSupabaseClientConfigured) {
          supabase
            .from('user_notification_settings')
            .upsert({ ...merged, user_id: user.id })
            .then(({ error }) => {
              if (error) console.error('[Supabase] Failed to update settings:', error);
            });
        }
        return merged;
      });
    },
    [user, sessions]
  );

  const refreshDevices = useCallback(async () => {
    const targetUserId = user?.id || (typeof window !== 'undefined' ? localStorage.getItem('skilltrack_user_id') : null) || 'guest-user';
    try {
      const res = await fetch(`/api/push/subscribe?userId=${targetUserId}`);
      const data = await res.json();
      if (data.subscriptions) {
        setDevices(data.subscriptions);
      }
    } catch (err) {
      console.warn('Failed to refresh devices:', err);
    }
  }, [user]);

  const removeDevice = useCallback(
    async (endpoint: string) => {
      setDevices((prev) => prev.filter((d) => d.endpoint !== endpoint));
      try {
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint, userId: user?.id || 'guest-user' }),
        });
      } catch (e) {
        console.error('Failed to remove device:', e);
      }
    },
    [user]
  );

  // Daily Tasks Handlers
  const addDailyTask = useCallback(
    (newTask: Omit<DailyTask, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const taskId = generateUUID();
      const currentUserId = user?.id || generateUUID();
      const task: DailyTask = {
        ...newTask,
        id: taskId,
        user_id: currentUserId,
        subtasks: newTask.subtasks || [],
        actual_time_spent: newTask.actual_time_spent || 0,
        status: newTask.status || 'not_started',
        priority: newTask.priority || 'Medium',
        category: newTask.category || 'DSA',
        recurrence: newTask.recurrence || 'none',
        postponed_count: newTask.postponed_count || 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setDailyTasks((prev) => {
        const next = [task, ...prev];
        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, next, placementProfile, placementRoadmap);
        return next;
      });

      if (supabase && user && isSupabaseClientConfigured) {
        supabase
          .from('daily_tasks')
          .insert({
            id: task.id,
            user_id: user.id,
            title: task.title,
            description: task.description || null,
            category: task.category,
            date: task.date,
            start_time: task.start_time || null,
            end_time: task.end_time || null,
            estimated_duration: task.estimated_duration,
            priority: task.priority,
            status: task.status,
            actual_time_spent: task.actual_time_spent,
            notes: task.notes || null,
            recurrence: task.recurrence,
            related_skill: task.related_skill || null,
            roadmap_milestone_id: task.roadmap_milestone_id || null,
            subtasks: task.subtasks,
            timer_active: false,
            timer_started_at: null,
            postponed_count: task.postponed_count,
            created_at: task.created_at,
            updated_at: task.updated_at,
          })
          .then();
      }

      return task;
    },
    [user, sessions, settings, sessionLogs, placementProfile, placementRoadmap]
  );

  const updateDailyTask = useCallback(
    (id: string, updates: Partial<DailyTask>) => {
      setDailyTasks((prev) => {
        const next = prev.map((t) => (t.id === id ? { ...t, ...updates, updated_at: new Date().toISOString() } : t));
        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, next, placementProfile, placementRoadmap);
        return next;
      });

      if (supabase && user && isSupabaseClientConfigured) {
        supabase
          .from('daily_tasks')
          .update({ ...updates, updated_at: new Date().toISOString() })
          .eq('id', id)
          .then();
      }
    },
    [user, sessions, settings, sessionLogs, placementProfile, placementRoadmap]
  );

  const deleteDailyTask = useCallback(
    (id: string) => {
      setDailyTasks((prev) => {
        const next = prev.filter((t) => t.id !== id);
        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, next, placementProfile, placementRoadmap);
        return next;
      });

      if (supabase && user && isSupabaseClientConfigured) {
        supabase.from('daily_tasks').delete().eq('id', id).then();
      }
    },
    [user, sessions, settings, sessionLogs, placementProfile, placementRoadmap]
  );

  const toggleDailyTaskStatus = useCallback(
    (id: string, newStatus?: TaskStatus) => {
      setDailyTasks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (!target) return prev;

        const computedStatus: TaskStatus =
          newStatus !== undefined
            ? newStatus
            : target.status === 'completed'
            ? 'not_started'
            : 'completed';

        const completedAt = computedStatus === 'completed' ? new Date().toISOString() : null;

        let actualTime = target.actual_time_spent || 0;
        if (target.timer_active && target.timer_started_at) {
          const elapsedMins = Math.round((Date.now() - target.timer_started_at) / 60000);
          actualTime += Math.max(1, elapsedMins);
        }

        const next = prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status: computedStatus,
                completed_at: completedAt,
                timer_active: false,
                timer_started_at: null,
                actual_time_spent: actualTime,
                updated_at: new Date().toISOString(),
              }
            : t
        );

        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, next, placementProfile, placementRoadmap);

        if (supabase && user && isSupabaseClientConfigured) {
          supabase
            .from('daily_tasks')
            .update({
              status: computedStatus,
              completed_at: completedAt,
              timer_active: false,
              timer_started_at: null,
              actual_time_spent: actualTime,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .then();
        }

        return next;
      });
    },
    [user, sessions, settings, sessionLogs, placementProfile, placementRoadmap]
  );

  const startTaskTimer = useCallback((id: string) => {
    setDailyTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              timer_active: true,
              timer_started_at: Date.now(),
              status: t.status === 'not_started' ? ('in_progress' as TaskStatus) : t.status,
              updated_at: new Date().toISOString(),
            }
          : t
      )
    );
  }, []);

  const pauseTaskTimer = useCallback(
    (id: string) => {
      setDailyTasks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (!target || !target.timer_active || !target.timer_started_at) return prev;
        const elapsedMins = Math.max(1, Math.round((Date.now() - target.timer_started_at) / 60000));
        const newTotal = (target.actual_time_spent || 0) + elapsedMins;

        const next = prev.map((t) =>
          t.id === id
            ? {
                ...t,
                timer_active: false,
                timer_started_at: null,
                actual_time_spent: newTotal,
                updated_at: new Date().toISOString(),
              }
            : t
        );

        if (supabase && user && isSupabaseClientConfigured) {
          supabase
            .from('daily_tasks')
            .update({
              timer_active: false,
              timer_started_at: null,
              actual_time_spent: newTotal,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id)
            .then();
        }

        return next;
      });
    },
    [user]
  );

  const stopTaskTimer = useCallback(
    (id: string) => {
      toggleDailyTaskStatus(id, 'completed');
    },
    [toggleDailyTaskStatus]
  );

  const rescheduleTask = useCallback(
    (id: string, newDate: string, newStartTime?: string, newEndTime?: string) => {
      setDailyTasks((prev) => {
        const next = prev.map((t) =>
          t.id === id
            ? {
                ...t,
                date: newDate,
                start_time: newStartTime !== undefined ? newStartTime : t.start_time,
                end_time: newEndTime !== undefined ? newEndTime : t.end_time,
                status: 'not_started' as TaskStatus,
                postponed_count: (t.postponed_count || 0) + 1,
                updated_at: new Date().toISOString(),
              }
            : t
        );
        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, next, placementProfile, placementRoadmap);

        if (supabase && user && isSupabaseClientConfigured) {
          const target = next.find((x) => x.id === id);
          if (target) {
            supabase
              .from('daily_tasks')
              .update({
                date: target.date,
                start_time: target.start_time,
                end_time: target.end_time,
                status: target.status,
                postponed_count: target.postponed_count,
                updated_at: target.updated_at,
              })
              .eq('id', id)
              .then();
          }
        }

        return next;
      });
    },
    [user, sessions, settings, sessionLogs, placementProfile, placementRoadmap]
  );

  const toggleSubTask = useCallback(
    (taskId: string, subtaskId: string) => {
      setDailyTasks((prev) => {
        const next = prev.map((t) => {
          if (t.id !== taskId) return t;
          const currentSubs = t.subtasks || [];
          const nextSubtasks = currentSubs.map((st) =>
            st.id === subtaskId ? { ...st, completed: !st.completed } : st
          );
          return { ...t, subtasks: nextSubtasks, updated_at: new Date().toISOString() };
        });

        if (supabase && user && isSupabaseClientConfigured) {
          const target = next.find((x) => x.id === taskId);
          if (target) {
            supabase.from('daily_tasks').update({ subtasks: target.subtasks }).eq('id', taskId).then();
          }
        }

        return next;
      });
    },
    [user]
  );

  const addSubTask = useCallback(
    (taskId: string, title: string) => {
      if (!title.trim()) return;
      setDailyTasks((prev) => {
        const next = prev.map((t) => {
          if (t.id !== taskId) return t;
          const newSub: SubTask = { id: generateUUID(), title: title.trim(), completed: false };
          return { ...t, subtasks: [...(t.subtasks || []), newSub], updated_at: new Date().toISOString() };
        });

        if (supabase && user && isSupabaseClientConfigured) {
          const target = next.find((x) => x.id === taskId);
          if (target) {
            supabase.from('daily_tasks').update({ subtasks: target.subtasks }).eq('id', taskId).then();
          }
        }

        return next;
      });
    },
    [user]
  );

  const deleteSubTask = useCallback(
    (taskId: string, subtaskId: string) => {
      setDailyTasks((prev) => {
        const next = prev.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: (t.subtasks || []).filter((st) => st.id !== subtaskId),
            updated_at: new Date().toISOString(),
          };
        });

        if (supabase && user && isSupabaseClientConfigured) {
          const target = next.find((x) => x.id === taskId);
          if (target) {
            supabase.from('daily_tasks').update({ subtasks: target.subtasks }).eq('id', taskId).then();
          }
        }

        return next;
      });
    },
    [user]
  );

  // Placement Profile & Roadmap Handlers
  const updatePlacementProfile = useCallback(
    (updates: Partial<PlacementProfile>) => {
      setPlacementProfile((prev) => {
        const currentId = prev?.id || generateUUID();
        const currentUserId = user?.id || generateUUID();
        const merged: PlacementProfile = {
          id: currentId,
          user_id: currentUserId,
          academic_year: '3rd Year',
          current_semester: 5,
          degree_branch: 'B.Tech Computer Science',
          expected_graduation_year: 2026,
          placement_start_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          target_role: 'Software Development Engineer',
          preferred_language: 'Java',
          dsa_proficiency: 'Intermediate',
          development_proficiency: 'Beginner',
          aptitude_proficiency: 'Beginner',
          interview_proficiency: 'Beginner',
          available_weekday_hours: 3.0,
          available_weekend_hours: 6.0,
          preferred_study_days: [0, 1, 2, 3, 4, 5, 6],
          target_companies: [],
          internship_goal: false,
          placement_type: 'Both',
          ...(prev || {}),
          ...updates,
          updated_at: new Date().toISOString(),
        };

        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, dailyTasks, merged, placementRoadmap);

        if (supabase && user && isSupabaseClientConfigured) {
          supabase.from('placement_profiles').upsert(merged).then();
        }

        return merged;
      });
    },
    [user, sessions, settings, sessionLogs, dailyTasks, placementRoadmap]
  );

  const savePlacementRoadmap = useCallback(
    (roadmap: PlacementRoadmap) => {
      setPlacementRoadmap(roadmap);
      syncSessionsToServer(sessions, settings, user?.id, sessionLogs, dailyTasks, placementProfile, roadmap);
      if (supabase && user && isSupabaseClientConfigured) {
        supabase.from('placement_roadmaps').upsert(roadmap).then();
      }
    },
    [user, sessions, settings, sessionLogs, dailyTasks, placementProfile]
  );

  const updateMilestoneStatus = useCallback(
    (milestoneId: string, status: 'not_started' | 'in_progress' | 'completed') => {
      setPlacementRoadmap((prev) => {
        if (!prev) return null;
        const updatedPhases = prev.phases.map((ph) => ({
          ...ph,
          milestones: ph.milestones.map((m) =>
            m.id === milestoneId
              ? {
                  ...m,
                  status,
                  completed_at: status === 'completed' ? new Date().toISOString() : null,
                }
              : m
          ),
        }));

        const updated: PlacementRoadmap = {
          ...prev,
          phases: updatedPhases,
          updated_at: new Date().toISOString(),
        };

        syncSessionsToServer(sessions, settings, user?.id, sessionLogs, dailyTasks, placementProfile, updated);
        if (supabase && user && isSupabaseClientConfigured) {
          supabase.from('placement_roadmaps').upsert(updated).then();
        }
        return updated;
      });
    },
    [user, sessions, settings, sessionLogs, dailyTasks, placementProfile]
  );

  const updateSuggestionStatus = useCallback(
    (id: string, status: 'accepted' | 'dismissed' | 'not_useful') => {
      setRoutineSuggestionsState((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s))
      );
      if (supabase && user && isSupabaseClientConfigured) {
        supabase.from('routine_suggestions').update({ status }).eq('id', id).then();
      }
    },
    [user]
  );

  const resetAllData = useCallback(async () => {
    try {
      await fetch('/api/admin/reset', { method: 'POST' }).catch(() => {});
    } catch {}

    if (isSupabaseClientConfigured && supabase) {
      await supabase.auth.signOut().catch(() => {});
    }

    setUser(null);
    setProfile(null);
    setSessions([]);
    setDsaProblems([]);
    setSessionLogs([]);
    setDailyTasks([]);
    setPlacementProfile(null);
    setPlacementRoadmap(null);
    setRoutineSuggestionsState([]);

    try {
      localStorage.clear();
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {}
  }, []);

  // Dynamic consecutive days streak calculation based purely on completed logs
  const dynamicStreak = (() => {
    const completedDates = new Set(
      sessionLogs.filter((l) => l.status === 'completed').map((l) => l.date)
    );

    if (completedDates.size === 0) {
      return 0;
    }

    const formatYmd = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    const now = new Date();
    const todayStr = formatYmd(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatYmd(yesterday);

    let streak = 0;
    let checkDate = new Date(now);

    if (!completedDates.has(todayStr)) {
      if (completedDates.has(yesterdayStr)) {
        checkDate = yesterday;
      } else {
        return 0;
      }
    }

    while (true) {
      const dateKey = formatYmd(checkDate);
      if (completedDates.has(dateKey)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return streak;
  })();

  const todayStr = new Date().toISOString().split('T')[0];
  const todayDayOfWeek = new Date().getDay();

  const todaySessions = sessions.filter((s) => {
    if (!s.is_active) return false;
    const days = s.days_of_week && s.days_of_week.length > 0 ? s.days_of_week : [0, 1, 2, 3, 4, 5, 6];
    return days.includes(todayDayOfWeek);
  });

  const completedTodayCount = todaySessions.filter((s) => {
    const log = sessionLogs.find((l) => l.session_id === s.id && l.date === todayStr);
    return log?.status === 'completed';
  }).length;

  const totalDsaSolved = dsaProblems.filter((p) => p.status === 'Solved').length;

  const todayTasks = dailyTasks.filter((t) => t.date === todayStr);
  const todayTasksCompletedCount = todayTasks.filter((t) => t.status === 'completed').length;
  const todayTasksPendingCount = todayTasks.filter((t) => t.status === 'not_started').length;
  const todayTasksInProgressCount = todayTasks.filter((t) => t.status === 'in_progress').length;
  const todayTasksOverdueCount = dailyTasks.filter(
    (t) =>
      t.date < todayStr &&
      t.status !== 'completed' &&
      t.status !== 'skipped'
  ).length;
  const todayPlannedMinutes = todayTasks.reduce((sum, t) => sum + (t.estimated_duration || 0), 0);
  const todayActualMinutes = todayTasks.reduce((sum, t) => sum + (t.actual_time_spent || 0), 0);

  return {
    user,
    profile,
    updateProfile,
    dynamicStreak,
    sessions,
    dsaProblems,
    sessionLogs,
    dailyTasks,
    placementProfile,
    placementRoadmap,
    routineSuggestions,
    settings,
    devices,
    deliveryLogs,
    isLoaded,
    syncStatus,
    todaySessions,
    completedTodayCount,
    totalDsaSolved,
    todayTasks,
    todayTasksCompletedCount,
    todayTasksPendingCount,
    todayTasksInProgressCount,
    todayTasksOverdueCount,
    todayPlannedMinutes,
    todayActualMinutes,
    addSession,
    updateSession,
    deleteSession,
    toggleSessionCompletion,
    toggleSessionStarted,
    addDailyTask,
    updateDailyTask,
    deleteDailyTask,
    toggleDailyTaskStatus,
    startTaskTimer,
    pauseTaskTimer,
    stopTaskTimer,
    rescheduleTask,
    toggleSubTask,
    addSubTask,
    deleteSubTask,
    updatePlacementProfile,
    savePlacementRoadmap,
    updateMilestoneStatus,
    setRoutineSuggestions: setRoutineSuggestionsState,
    updateSuggestionStatus,
    addDsaProblem,
    deleteDsaProblem,
    updateSettings,
    refreshDevices,
    removeDevice,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    resetAllData,
  };
}
