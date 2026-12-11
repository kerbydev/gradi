import React, { useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { AssessmentsPage } from '@/pages/AssessmentsPage';
import { AuthPage } from '@/pages/AuthPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { DemoPage } from '@/pages/DemoPage';
import { GwaPage } from '@/pages/GwaPage';
import { HistoryAnalyticsPage } from '@/pages/HistoryAnalyticsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { SemestersPage } from '@/pages/SemestersPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StandaloneToolPage } from '@/pages/StandaloneToolPage';
import { SubjectWorkspacePage } from '@/pages/SubjectWorkspacePage';
import { SubjectsPage } from '@/pages/SubjectsPage';
import { AppStateProvider, useAppState } from '@/state/AppStateContext';
import { RouterProvider, useRouter } from '@/state/RouterContext';

const AUTH_ROUTES = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
]);

function resolvePageMeta(path: string): { title: string; docTitle: string } {
  if (path === '/dashboard') return { title: 'Home', docTitle: 'Home — Gradi' };
  if (path === '/semesters') {
    return { title: 'Semesters', docTitle: 'Semesters — Gradi' };
  }
  if (path === '/subjects') {
    return { title: 'Subjects', docTitle: 'Subjects — Gradi' };
  }
  if (path.startsWith('/subjects/')) {
    return { title: 'Subject', docTitle: 'Subject — Gradi' };
  }
  if (path === '/assessments') {
    return { title: 'Assessments & Deadlines', docTitle: 'Assessments & Deadlines — Gradi' };
  }
  if (path === '/grade-calculator') {
    return { title: 'Grade Calculator', docTitle: 'Grade Calculator — Gradi' };
  }
  if (path === '/grade-predictor') {
    return { title: 'Grade Predictor', docTitle: 'Grade Predictor — Gradi' };
  }
  if (path === '/gwa' || path === '/gwa-calculator') {
    return { title: 'GWA Calculator', docTitle: 'GWA — Gradi' };
  }
  if (path === '/history') {
    return { title: 'History & Stats', docTitle: 'History — Gradi' };
  }
  if (path === '/analytics') {
    return { title: 'History & Stats', docTitle: 'Analytics — Gradi' };
  }
  if (path === '/settings') {
    return { title: 'Settings', docTitle: 'Settings — Gradi' };
  }
  if (path === '/demo') {
    return { title: 'Workspace Controls', docTitle: 'Gradi' };
  }
  if (path === '/login') return { title: 'Sign in', docTitle: 'Sign in — Gradi' };
  if (path === '/register') {
    return { title: 'Create account', docTitle: 'Create account — Gradi' };
  }
  if (path === '/forgot-password') {
    return { title: 'Forgot password', docTitle: 'Reset Password — Gradi' };
  }
  if (path === '/reset-password') {
    return { title: 'Reset password', docTitle: 'New Password — Gradi' };
  }
  return { title: 'Not Found', docTitle: 'Not Found — Gradi' };
}

function AppRouterView() {
  const { path, navigate } = useRouter();
  const { session, authLoading } = useAppState();

  const isAuthRoute = AUTH_ROUTES.has(path);
  const meta = resolvePageMeta(path);

  useEffect(() => {
    document.title = meta.docTitle;
  }, [meta.docTitle]);

  useEffect(() => {
    if (authLoading) return;
    if (path === '/' || path === '') {
      navigate(session ? '#/dashboard' : '#/login', { replace: true });
      return;
    }
    if (!session && !isAuthRoute) {
      navigate('#/login', { replace: true });
      return;
    }
    if (session && (path === '/login' || path === '/register')) {
      navigate('#/dashboard', { replace: true });
    }
  }, [authLoading, session, path, isAuthRoute, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#07080A] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-[#5CD8B4] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (path === '/login') return <AuthPage view="login" />;
  if (path === '/register') return <AuthPage view="register" />;
  if (path === '/forgot-password') return <AuthPage view="forgot" />;
  if (path === '/reset-password') return <AuthPage view="reset" />;

  if (!session) return <AuthPage view="login" />;

  const renderScreen = () => {
    if (path === '/dashboard') return <DashboardPage />;
    if (path === '/semesters') return <SemestersPage />;
    if (path === '/subjects') return <SubjectsPage />;
    if (path.startsWith('/subjects/')) {
      const id = path.slice('/subjects/'.length);
      return <SubjectWorkspacePage subjectId={id} />;
    }
    if (path === '/assessments') return <AssessmentsPage />;
    if (path === '/grade-calculator') {
      return <StandaloneToolPage mode="calculator" />;
    }
    if (path === '/grade-predictor') {
      return <StandaloneToolPage mode="predictor" />;
    }
    if (path === '/gwa' || path === '/gwa-calculator') return <GwaPage />;
    if (path === '/history') return <HistoryAnalyticsPage initialTab="history" />;
    if (path === '/analytics') {
      return <HistoryAnalyticsPage initialTab="analytics" />;
    }
    if (path === '/settings') return <SettingsPage />;
    if (path === '/demo') return <DemoPage />;
    return <NotFoundPage />;
  };

  return <AppShell title={meta.title}>{renderScreen()}</AppShell>;
}

export default function App() {
  return (
    <RouterProvider>
      <AppStateProvider>
        <AppRouterView />
        <ToastContainer />
      </AppStateProvider>
    </RouterProvider>
  );
}
