import React, { useEffect, useState } from 'react';
import { BarChart3, History } from 'lucide-react';
import { AnalyticsView } from '@/components/history/AnalyticsView';
import { HistoryView } from '@/components/history/HistoryView';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';

type ViewMode = 'history' | 'analytics';

export function HistoryAnalyticsPage({
  initialTab = 'history',
}: {
  initialTab?: ViewMode;
}) {
  const { navigate } = useRouter();
  const { snapshot } = useAppState();
  const [tab, setTab] = useState<ViewMode>(initialTab);

  const semesters = snapshot?.semesters ?? [];
  const allSubjects = snapshot?.subjects ?? [];
  const decimals = snapshot?.profile.gwa_decimals ?? 2;

  const [leftSemId, setLeftSemId] = useState('');
  const [rightSemId, setRightSemId] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (semesters.length === 0) return;
    if (!leftSemId || !semesters.some((s) => s.id === leftSemId)) {
      setLeftSemId(semesters[0].id);
    }
    if (!rightSemId || !semesters.some((s) => s.id === rightSemId)) {
      setRightSemId(semesters[1]?.id ?? semesters[0].id);
    }
  }, [semesters, leftSemId, rightSemId]);

  if (semesters.length === 0) {
    return (
      <EmptyState
        icon={<History className="h-6 w-6" />}
        title="No academic history yet"
        description="Once you add semesters and save grades, your GWA history, comparisons, and trend charts will appear here."
        actionLabel="Manage semesters"
        onAction={() => navigate('#/semesters')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 p-1 rounded-full bg-[#141418] border border-[#26262C]">
          <button
            type="button"
            onClick={() => {
              setTab('history');
              navigate('#/history');
            }}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
              tab === 'history'
                ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Past semesters</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('analytics');
              navigate('#/analytics');
            }}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
              tab === 'analytics'
                ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Grade trends</span>
          </button>
        </div>
      </div>

      {tab === 'history' ? (
        <HistoryView
          semesters={semesters}
          allSubjects={allSubjects}
          decimals={decimals}
          leftSemId={leftSemId}
          rightSemId={rightSemId}
          onLeftSemChange={setLeftSemId}
          onRightSemChange={setRightSemId}
        />
      ) : (
        <AnalyticsView />
      )}
    </div>
  );
}
