import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { SubjectWorkspaceContent } from '@/pages/SubjectWorkspacePage';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';

export function StandaloneToolPage({
  mode,
}: {
  mode: 'calculator' | 'predictor';
}) {
  const { navigate } = useRouter();
  const { selectedSemester, selectedSemesterSubjects } = useAppState();
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (selectedSemesterSubjects.length === 0) {
      setSelectedId('');
      return;
    }
    if (!selectedSemesterSubjects.some((s) => s.id === selectedId)) {
      const preferred =
        selectedSemesterSubjects.find((s) => s.tracking_mode === 'assessments') ??
        selectedSemesterSubjects[0];
      setSelectedId(preferred.id);
    }
  }, [selectedSemesterSubjects, selectedId]);

  if (!selectedSemester || selectedSemesterSubjects.length === 0) {
    return (
      <EmptyState
        icon={<BookOpen className="h-6 w-6" />}
        title="No subjects in this semester yet"
        description="Add a subject in your active semester to use this grade tool."
        actionLabel="Go to Subjects"
        onAction={() => navigate('#/subjects')}
      />
    );
  }

  const activeSubject =
    selectedSemesterSubjects.find((s) => s.id === selectedId) ??
    selectedSemesterSubjects[0];

  return (
    <div className="space-y-6">
      <div className="gradi-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            {mode === 'calculator' ? 'Grade Calculator' : 'Grade Predictor'}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Pick any subject from your selected semester
          </p>
        </div>
        <select
          aria-label="Choose subject"
          value={activeSubject.id}
          onChange={(e) => setSelectedId(e.target.value)}
          className="min-h-[44px] sm:min-w-[260px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
        >
          {selectedSemesterSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} · {s.name}
            </option>
          ))}
        </select>
      </div>

      <SubjectWorkspaceContent
        subject={activeSubject}
        initialTab={mode === 'calculator' ? 'scores' : 'predictor'}
        hideBreadcrumb
      />
    </div>
  );
}
