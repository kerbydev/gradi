import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Edit2,
  Plus,
} from 'lucide-react';
import { AssessmentModal } from '@/components/modals/AssessmentModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { computeAssessmentPercentage } from '@/services/calculations';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import type { Assessment, Subject } from '@/types/gradi';

type TaskFilter = 'all' | 'upcoming' | 'overdue' | 'completed';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function AssessmentsPage() {
  const { navigate } = useRouter();
  const { snapshot, selectedSemester, selectedSemesterSubjects } =
    useAppState();

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [quickAddSubjectId, setQuickAddSubjectId] = useState('');
  const [editingPair, setEditingPair] = useState<{
    assessment: Assessment | null;
    subject: Subject;
  } | null>(null);

  const today = todayIso();
  const limit14 = addDaysIso(14);

  const assessmentSubjects = useMemo(
    () =>
      selectedSemesterSubjects.filter((s) => s.tracking_mode === 'assessments'),
    [selectedSemesterSubjects],
  );

  useEffect(() => {
    if (!assessmentSubjects.some((subject) => subject.id === quickAddSubjectId)) {
      setQuickAddSubjectId(assessmentSubjects[0]?.id ?? '');
    }
  }, [assessmentSubjects, quickAddSubjectId]);

  const tasks = useMemo(() => {
    if (!snapshot) return [];
    const subjMap = new Map(selectedSemesterSubjects.map((s) => [s.id, s]));
    const catMap = new Map(snapshot.categories.map((c) => [c.id, c]));

    return snapshot.assessments
      .filter((a) => subjMap.has(a.subject_id))
      .map((a) => {
        const subject = subjMap.get(a.subject_id)!;
        const category = catMap.get(a.category_id);
        const overdue =
          !a.is_completed && a.due_date !== null && a.due_date < today;
        const dueSoon =
          !a.is_completed &&
          a.due_date !== null &&
          a.due_date >= today &&
          a.due_date <= limit14;
        return {
          assessment: a,
          subject,
          categoryName: category?.name ?? 'General',
          overdue,
          dueSoon,
        };
      })
      .sort((a, b) => {
        if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
        if (a.assessment.is_completed !== b.assessment.is_completed) {
          return a.assessment.is_completed ? 1 : -1;
        }
        return (a.assessment.due_date ?? '9999-99-99').localeCompare(
          b.assessment.due_date ?? '9999-99-99',
        );
      });
  }, [snapshot, selectedSemesterSubjects, today, limit14]);

  const filteredTasks = useMemo(() => {
    if (filter === 'overdue') return tasks.filter((t) => t.overdue);
    if (filter === 'upcoming') {
      return tasks.filter(
        (t) => !t.assessment.is_completed && !t.overdue,
      );
    }
    if (filter === 'completed') {
      return tasks.filter((t) => t.assessment.is_completed);
    }
    return tasks;
  }, [tasks, filter]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      upcoming: tasks.filter((t) => !t.assessment.is_completed && !t.overdue)
        .length,
      overdue: tasks.filter((t) => t.overdue).length,
      completed: tasks.filter((t) => t.assessment.is_completed).length,
    }),
    [tasks],
  );

  if (!selectedSemester || selectedSemesterSubjects.length === 0) {
    return (
      <EmptyState
        icon={<CheckSquare className="h-6 w-6" />}
        title="No subjects in this semester yet"
        description="Add subjects first, then keep quizzes, assignments, and exam dates together here."
        actionLabel="Go to Subjects"
        onAction={() => navigate('#/subjects')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'all', label: `All · ${counts.all}` },
              { key: 'overdue', label: `Overdue · ${counts.overdue}` },
              { key: 'upcoming', label: `To do · ${counts.upcoming}` },
              { key: 'completed', label: `Done · ${counts.completed}` },
            ] as { key: TaskFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`min-h-[40px] px-3.5 rounded-full border text-xs sm:text-sm font-medium tabular-nums transition-colors duration-150 ${
                filter === tab.key
                  ? 'bg-[#5CD8B4] border-[#5CD8B4] text-[#07080A] font-semibold'
                  : 'bg-[#141418] border-[#26262C] text-[#A1A1AA] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {assessmentSubjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
          {assessmentSubjects.length > 1 && (
            <select
              aria-label="Choose a subject for the new assessment"
              value={quickAddSubjectId}
              onChange={(event) => setQuickAddSubjectId(event.target.value)}
              className="min-h-[42px] max-w-[220px] rounded-full bg-[#141418] border border-[#26262C] px-3.5 text-xs sm:text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
            >
              {assessmentSubjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              const subject = assessmentSubjects.find((item) => item.id === quickAddSubjectId) ?? assessmentSubjects[0];
              if (subject) setEditingPair({ assessment: null, subject });
            }}
            className="min-h-[42px] px-4 rounded-full bg-gradient-to-r from-[#6AE2BF] to-[#44C29E] hover:from-[#7CEBD0] hover:to-[#56CFA9] text-[#060709] text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_18px_rgba(92,216,180,0.22)] active:scale-[0.98] transition-all duration-150"
          >
            <Plus className="h-4 w-4" />
            <span>Add assessment</span>
          </button>
          </div>
        )}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="Nothing to show here"
          description={
            filter === 'overdue'
              ? 'No overdue items right now. You’re all caught up.'
              : 'Add quizzes, labs, or upcoming exams inside any subject to keep track of due dates.'
          }
          actionLabel="Browse Subjects"
          onAction={() => navigate('#/subjects')}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map(
            ({ assessment, subject, categoryName, overdue, dueSoon }) => {
              const pct = computeAssessmentPercentage(assessment);
              return (
                <div
                  key={assessment.id}
                  className="gradi-card px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        assessment.is_completed
                          ? 'bg-[#5CD8B4]'
                          : overdue
                            ? 'bg-[#F87171]'
                            : dueSoon
                              ? 'bg-[#FBBF24]'
                              : 'bg-[#52525B]'
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`#/subjects/${subject.id}`)}
                          className="px-2 py-0.5 rounded-md bg-[#5CD8B4]/12 text-[11px] font-semibold text-[#5CD8B4]"
                        >
                          {subject.code}
                        </button>
                        <span className="text-sm font-medium text-white truncate">
                          {assessment.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#71717A]">
                        {categoryName} · {assessment.due_date || 'No due date'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!assessment.is_completed && overdue && (
                      <StatusBadge variant="red" icon="none" label="Late" />
                    )}
                    {!assessment.is_completed && !overdue && dueSoon && (
                      <StatusBadge variant="amber" icon="none" label="Soon" />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setEditingPair({ assessment, subject })
                      }
                      className="min-h-[38px] px-3 rounded-full bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-xs font-semibold text-white inline-flex items-center gap-1.5 tabular-nums"
                    >
                      <Edit2 className="h-3.5 w-3.5 text-[#5CD8B4]" />
                      <span>
                        {pct !== null ? 'Edit score' : 'Add score'}
                      </span>
                    </button>
                    <a
                      href={`#/subjects/${subject.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`#/subjects/${subject.id}`);
                      }}
                      aria-label={`Open ${subject.code}`}
                      className="min-h-[38px] min-w-[38px] rounded-full bg-[#1E1E24] hover:bg-[#27272F] flex items-center justify-center text-[#A1A1AA] hover:text-white"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              );
            },
          )}
        </div>
      )}

      {editingPair && snapshot && (
        <AssessmentModal
          open={true}
          onClose={() => setEditingPair(null)}
          subject={editingPair.subject}
          categories={snapshot.categories.filter(
            (c) => c.subject_id === editingPair.subject.id,
          )}
          assessments={snapshot.assessments.filter(
            (assessment) => assessment.subject_id === editingPair.subject.id,
          )}
          editing={editingPair.assessment}
        />
      )}
    </div>
  );
}
