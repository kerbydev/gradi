import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as api from '@/api/gradiApi';
import * as auth from '@/auth/auth';
import type { WorkspaceSnapshot } from '@/api/gradiApi';
import type {
  Profile,
  Semester,
  Subject,
  ToastMessage,
  UserSession,
} from '@/types/gradi';

interface AppStateContextValue {
  session: UserSession | null;
  authLoading: boolean;
  workspaceLoading: boolean;
  snapshot: WorkspaceSnapshot | null;
  selectedSemester: Semester | null;
  selectedSemesterSubjects: Subject[];
  toasts: ToastMessage[];
  showToast: (
    type: ToastMessage['type'],
    title: string,
    description?: string,
  ) => void;
  dismissToast: (id: string) => void;
  refreshWorkspace: () => Promise<void>;
  selectSemester: (semesterId: string) => Promise<void>;
  updateProfileAction: (
    updates: Partial<
      Pick<
        Profile,
        | 'full_name'
        | 'university'
        | 'program'
        | 'year_level'
        | 'gwa_decimals'
        | 'active_semester_id'
        | 'default_grading_profile_id'
      >
    >,
  ) => Promise<void>;
  signOutAction: () => Promise<void>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      type: ToastMessage['type'],
      title: string,
      description?: string,
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const loadSnapshotForUser = useCallback(
    async (userId: string) => {
      setWorkspaceLoading(true);
      try {
        const data = await api.fetchWorkspaceSnapshot(userId);
        setSnapshot(data);
      } catch (err) {
        showToast(
          'error',
          'Could not load workspace',
          err instanceof Error ? err.message : 'Please try refreshing.',
        );
      } finally {
        setWorkspaceLoading(false);
      }
    },
    [showToast],
  );

  const refreshWorkspace = useCallback(async () => {
    if (!session?.user.id) return;
    const data = await api.fetchWorkspaceSnapshot(session.user.id);
    setSnapshot(data);
  }, [session?.user.id]);

  useEffect(() => {
    let mounted = true;
    auth
      .getSession()
      .then((initial) => {
        if (!mounted) return;
        setSession(initial);
        setAuthLoading(false);
        if (initial?.user.id) {
          loadSnapshotForUser(initial.user.id);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthLoading(false);
        showToast(
          'error',
          'Session error',
          err instanceof Error ? err.message : 'Could not verify your session.',
        );
      });

    const unsub = auth.onAuthStateChange((nextSession) => {
      setSession(nextSession);
      if (nextSession?.user.id) {
        loadSnapshotForUser(nextSession.user.id);
      } else {
        setSnapshot(null);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [loadSnapshotForUser, showToast]);

  const selectedSemester = useMemo(() => {
    if (!snapshot || snapshot.semesters.length === 0) return null;
    const byProfile = snapshot.semesters.find(
      (s) => s.id === snapshot.profile.active_semester_id,
    );
    if (byProfile) return byProfile;
    const activeOne = snapshot.semesters.find((s) => s.status === 'active');
    return activeOne ?? snapshot.semesters[0];
  }, [snapshot]);

  const selectedSemesterSubjects = useMemo(() => {
    if (!snapshot || !selectedSemester) return [];
    return snapshot.subjects.filter(
      (s) => s.semester_id === selectedSemester.id,
    );
  }, [snapshot, selectedSemester]);

  const selectSemester = useCallback(
    async (semesterId: string) => {
      if (!session?.user.id) return;
      await api.updateProfile(session.user.id, {
        active_semester_id: semesterId,
      });
      await refreshWorkspace();
    },
    [session?.user.id, refreshWorkspace],
  );

  const updateProfileAction = useCallback(
    async (
      updates: Partial<
        Pick<
          Profile,
          | 'full_name'
          | 'university'
          | 'program'
          | 'year_level'
          | 'gwa_decimals'
          | 'active_semester_id'
          | 'default_grading_profile_id'
        >
      >,
    ) => {
      if (!session?.user.id) return;
      await api.updateProfile(session.user.id, updates);
      await refreshWorkspace();
    },
    [session?.user.id, refreshWorkspace],
  );

  const signOutAction = useCallback(async () => {
    await auth.signOut();
    showToast('info', 'Signed out', 'See you next study session.');
  }, [showToast]);

  const value = useMemo<AppStateContextValue>(
    () => ({
      session,
      authLoading,
      workspaceLoading,
      snapshot,
      selectedSemester,
      selectedSemesterSubjects,
      toasts,
      showToast,
      dismissToast,
      refreshWorkspace,
      selectSemester,
      updateProfileAction,
      signOutAction,
    }),
    [
      session,
      authLoading,
      workspaceLoading,
      snapshot,
      selectedSemester,
      selectedSemesterSubjects,
      toasts,
      showToast,
      dismissToast,
      refreshWorkspace,
      selectSemester,
      updateProfileAction,
      signOutAction,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
