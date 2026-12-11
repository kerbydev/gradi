import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  GraduationCap,
  Plus,
  Sparkles,
} from 'lucide-react';
import { SemesterModal } from '@/components/modals/SemesterModal';
import { SubjectModal } from '@/components/modals/SubjectModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RadialGauge } from '@/components/ui/VisualMeters';
import {
  calculateGwaSummary,
  computeSubjectStanding,
} from '@/services/calculations';
import {
  TERM_SHORT_LABELS,
  formatGwa,
  formatNumericGrade,
  formatUnits,
} from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';

function todayIso(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatDueLabel(dueDate: string): string {
  const today = todayIso();
  if (dueDate === today) return 'Today';
  const d1 = new Date(today + 'T00:00:00').getTime();
  const d2 = new Date(dueDate + 'T00:00:00').getTime();
  const diffDays = Math.round((d2 - d1) / 86400000);
  if (diffDays < 0) return `${Math.abs(diffDays)}d late`;
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays}d`;
}

export function DashboardPage() {
  const { navigate } = useRouter();
  const {
    snapshot,
    workspaceLoading,
    selectedSemester,
    selectedSemesterSubjects,
  } = useAppState();
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);

  const decimals = snapshot?.profile.gwa_decimals ?? 2;

  const semesterGwa = useMemo(
    () => calculateGwaSummary(selectedSemesterSubjects),
    [selectedSemesterSubjects],
  );

  const cumulativeGwa = useMemo(
    () => calculateGwaSummary(snapshot?.subjects ?? []),
    [snapshot?.subjects],
  );

  const totalUnits = useMemo(
    () =>
      selectedSemesterSubjects.reduce((sum, s) => sum + Number(s.units), 0),
    [selectedSemesterSubjects],
  );

  const subjectCardsData = useMemo(() => {
    if (!snapshot) return [];
    return selectedSemesterSubjects.map((subject) => {
      const cats = snapshot.categories.filter(
        (c) => c.subject_id === subject.id,
      );
      const items = snapshot.assessments.filter(
        (a) => a.subject_id === subject.id,
      );
      const standing = computeSubjectStanding(subject, cats, items);
      return { subject, standing };
    });
  }, [snapshot, selectedSemesterSubjects]);

  const assessmentStats = useMemo(() => {
    if (!snapshot) {
      return {
        total: 0,
        completed: 0,
        upcoming14: [] as Array<{
          id: string;
          name: string;
          dueDate: string;
          subjectId: string;
          subjectCode: string;
          overdue: boolean;
        }>,
        overdueCount: 0,
      };
    }
    const subjectMap = new Map(
      selectedSemesterSubjects.map((s) => [s.id, s]),
    );
    const activeAssessments = snapshot.assessments.filter((a) =>
      subjectMap.has(a.subject_id),
    );
    const total = activeAssessments.length;
    const completed = activeAssessments.filter((a) => a.is_completed).length;

    const today = todayIso();
    const limit14 = addDaysIso(14);

    const upcoming14 = activeAssessments
      .filter(
        (a) =>
          !a.is_completed && a.due_date !== null && a.due_date <= limit14,
      )
      .map((a) => ({
        id: a.id,
        name: a.name,
        dueDate: a.due_date!,
        subjectId: a.subject_id,
        subjectCode: subjectMap.get(a.subject_id)?.code ?? '',
        overdue: a.due_date! < today,
      }))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const overdueCount = upcoming14.filter((item) => item.overdue).length;
    return { total, completed, upcoming14, overdueCount };
  }, [snapshot, selectedSemesterSubjects]);

  if (workspaceLoading || !snapshot) {
    return <DashboardSkeleton />;
  }

  // First-Time Empty State (0 semesters)
  if (snapshot.semesters.length === 0) {
    return (
      <>
        <div className="mx-auto max-w-4xl space-y-5 py-4 sm:py-10">
          <section className="gradi-dashboard-hero relative overflow-hidden rounded-[24px] p-6 sm:p-10">
            <div className="relative z-10 max-w-2xl">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#7CEBD0]/25 bg-[#5CD8B4]/10 text-[#7CEBD0]"><GraduationCap className="h-6 w-6" /></div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7CEBD0]">Let’s set up your study space</p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">Make this semester yours.</h2>
              <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-[#53645B]">Create your current semester first. Then add your subjects and start tracking scores, deadlines, and your GWA.</p>
              <button type="button" onClick={() => setSemesterModalOpen(true)} className="mt-6 min-h-[48px] rounded-xl bg-[#5CD8B4] px-5 text-sm font-semibold text-[#07080A] hover:bg-[#78E6C6] inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(84,223,181,0.18)]">
                <CalendarPlus className="h-4 w-4" /> Create my semester
              </button>
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#54DFB5]/10 blur-3xl" />
          </section>
          <ol aria-label="Getting started" className="grid grid-cols-1 divide-y divide-[#26262C] overflow-hidden rounded-2xl border border-[#26262C] bg-white/80 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              ['01', 'Create a semester'],
              ['02', 'Add your subjects'],
              ['03', 'Track grades and deadlines'],
            ].map(([number, label]) => <li key={number} className="flex items-center gap-3 px-4 py-4 sm:px-5"><span className="text-xs font-bold tracking-wide text-[#5CD8B4]">{number}</span><span className="text-sm font-medium text-[#53645B]">{label}</span></li>)}
          </ol>
        </div>
        <SemesterModal
          open={semesterModalOpen}
          onClose={() => setSemesterModalOpen(false)}
        />
      </>
    );
  }

  const completionRatio =
    assessmentStats.total > 0
      ? Math.round((assessmentStats.completed / assessmentStats.total) * 100)
      : 0;

  const dueNextCount = assessmentStats.upcoming14.filter(
    (i) => !i.overdue,
  ).length;
  const firstName =
    snapshot.profile.full_name.split(' ').filter(Boolean)[0] || 'there';

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#5CD8B4]">Your study nook <span aria-hidden="true">✦</span></p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Hey {firstName}, ready when you are.
          </h2>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            A clear look at your grades and what’s coming up.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSubjectModalOpen(true)}
          className="min-h-[46px] px-5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold inline-flex items-center gap-2 shadow-[0_8px_24px_rgba(84,223,181,0.18)] transition-colors"
        >
          <Plus className="h-4 w-4" /> Add subject
        </button>
      </div>

      <section aria-label="A little encouragement" className="gradi-dashboard-hero relative overflow-hidden rounded-[24px] px-5 py-4 sm:px-6">
        <div className="relative z-10 flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#DDF7EB] text-[#168264]"><Sparkles className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#20332A]">One step at a time. You’ve got this.</p>
              {selectedSemester && <span className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#53645B]">{selectedSemester.academic_year} · {TERM_SHORT_LABELS[selectedSemester.term]}</span>}
            </div>
            <p className="mt-1 text-xs text-[#53645B]">You’ve checked off {assessmentStats.completed} of {assessmentStats.total} tracked items this semester.</p>
          </div>
          <div className="hidden w-28 sm:block">
            <div className="h-2 overflow-hidden rounded-full bg-[#DCE9DE]"><div className="h-full rounded-full bg-[#54CFA9] transition-[width]" style={{ width: `${completionRatio}%` }} /></div>
            <p className="mt-1 text-right text-[10px] text-[#718078]">{completionRatio}% done</p>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-44 w-44 rounded-full bg-[#FFBE70]/20 blur-2xl" />
      </section>

      <section aria-label="Previous semester summary" className="hidden">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-center">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7CEBD0]">Your semester so far</span>
              {selectedSemester && <span className="rounded-full bg-white/80 px-3 py-1 text-xs text-[#53645B]">{selectedSemester.academic_year} · {TERM_SHORT_LABELS[selectedSemester.term]}</span>}
            </div>
            <div>
              <p className="text-sm text-[#53645B]">Semester GWA</p>
              <p className="mt-1 text-6xl sm:text-7xl font-bold tracking-[-0.06em] leading-none text-[#20332A] tabular-nums">{formatGwa(semesterGwa.gwa, decimals)}</p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[#53645B]">
                {semesterGwa.gwa === null
                  ? 'Save a final grade for a subject to calculate your semester GWA.'
                  : 'Based on the final grades you’ve saved for this semester.'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#26262C] bg-[#F5FAF5] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#53645B]">Little wins so far</p>
                <p className="mt-2 text-2xl font-bold text-[#20332A] tabular-nums">{assessmentStats.completed}<span className="ml-1 text-sm font-medium text-[#718078]">of {assessmentStats.total}</span></p>
                <p className="text-xs text-[#718078]">completed this semester</p>
              </div>
              <RadialGauge percent={completionRatio} size={84} strokeWidth={7} label={<span className="text-base">{completionRatio}%</span>} />
            </div>
            <div className="mt-5 grid grid-cols-3 divide-x divide-[#26262C] border-t border-[#26262C] pt-4">
              <div className="pr-3"><p className="text-xl font-semibold text-[#20332A] tabular-nums">{selectedSemesterSubjects.length}</p><p className="mt-0.5 text-[11px] text-[#718078]">Subjects</p></div>
              <div className="px-3"><p className="text-xl font-semibold text-[#20332A] tabular-nums">{formatUnits(totalUnits)}</p><p className="mt-0.5 text-[11px] text-[#718078]">Units</p></div>
              <div className="pl-3"><p className={`text-xl font-semibold tabular-nums ${assessmentStats.overdueCount ? 'text-[#F87171]' : 'text-[#20332A]'}`}>{assessmentStats.overdueCount || dueNextCount}</p><p className="mt-0.5 text-[11px] text-[#718078]">{assessmentStats.overdueCount ? 'Overdue' : 'Due soon'}</p></div>
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full bg-[#54DFB5]/10 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 left-1/3 h-64 w-64 rounded-full bg-[#FFBE70]/10 blur-3xl" />
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)] gap-8 xl:gap-10 items-start">
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Your notebooks <span aria-hidden="true">📚</span></h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">Choose a subject to jump back in.</p>
            </div>
            <a href="#/subjects" onClick={(e) => { e.preventDefault(); navigate('#/subjects'); }} className="shrink-0 text-sm font-medium text-[#5CD8B4] hover:text-[#78E6C6] inline-flex items-center gap-1.5">
              All subjects <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          {subjectCardsData.length === 0 ? (
            <EmptyState icon={<BookOpen className="h-6 w-6" />} title="Add your first subject" description="Start with one subject. You can add its grade groups and first assessment right after." actionLabel="Add subject" onAction={() => setSubjectModalOpen(true)} />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subjectCardsData.map(({ subject, standing }, cardIndex) => {
                const pct = standing.currentAverage;
                const progress = subject.tracking_mode === 'assessments' ? Math.min(100, Math.max(0, pct ?? 0)) : subject.final_grade !== null ? 100 : 0;
                const gradeLabel = subject.tracking_mode === 'assessments' ? pct !== null ? `${pct.toFixed(0)}%` : 'No scores' : subject.final_status ?? (subject.final_grade !== null ? formatNumericGrade(subject.final_grade) : 'No grade');
                const notebookThemes = ['bg-[#DDF7EB] text-[#168264]', 'bg-[#FFF0D9] text-[#9C6200]', 'bg-[#E9E4FF] text-[#6550A6]', 'bg-[#FFE5E5] text-[#A74747]'];
                return (
                  <a key={subject.id} href={`#/subjects/${subject.id}`} onClick={(e) => { e.preventDefault(); navigate(`#/subjects/${subject.id}`); }} className="group relative overflow-hidden rounded-[22px] border border-[#DEE7DF] bg-white p-4 shadow-[0_5px_16px_rgba(35,65,48,0.05)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_24px_rgba(35,65,48,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] sm:p-5">
                    <div className={`mb-5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${notebookThemes[cardIndex % notebookThemes.length]}`}><BookOpen className="h-5 w-5" /></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5CD8B4]">{subject.code}</span>
                        <span className="text-[11px] text-[#71717A]">{formatUnits(subject.units)}</span>
                      </div>
                      <h3 className="mt-0.5 truncate text-base font-semibold text-white group-hover:text-[#7CEBD0]">{subject.name}</h3>
                      <div className="mt-3 flex items-center gap-2.5">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E0EBE2]"><div className="h-full rounded-full bg-[#54DFB5] transition-[width]" style={{ width: `${progress}%` }} /></div>
                        <span className="whitespace-nowrap text-[11px] text-[#A1A1AA] tabular-nums">{progress}%</span>
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[#DEE7DF] pt-3">
                      <span className="text-[11px] text-[#718078]">{subject.tracking_mode === 'assessments' ? `${standing.completedAssessments}/${standing.totalAssessments} scored` : 'Manual grade'}</span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F7F1] px-2.5 py-1 text-xs font-semibold text-[#20332A]">{gradeLabel}<ArrowRight className="h-3 w-3 text-[#168264] transition-transform group-hover:translate-x-0.5" /></span>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Coming up</h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">Deadlines in the next 14 days.</p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#26262C] bg-white/90">
            {assessmentStats.upcoming14.length === 0 ? (
              <div className="flex items-start gap-3 px-4 py-5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#5CD8B4]" />
                <div><p className="text-sm font-medium text-white">Nothing due soon</p><p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">Add due dates to assessments and they’ll show up here.</p></div>
              </div>
            ) : (
              <div className="divide-y divide-[#26262C]">
                {assessmentStats.upcoming14.slice(0, 5).map((item) => (
                  <a key={item.id} href={`#/subjects/${item.subjectId}`} onClick={(e) => { e.preventDefault(); navigate(`#/subjects/${item.subjectId}`); }} className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/[0.035]">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.overdue ? 'bg-[#F87171]' : 'bg-[#FBBF24]'}`} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-white">{item.name}</span><span className="mt-0.5 block text-xs text-[#71717A]">{item.subjectCode}</span></span>
                    <StatusBadge variant={item.overdue ? 'red' : 'amber'} icon="none" label={formatDueLabel(item.dueDate)} />
                  </a>
                ))}
              </div>
            )}
            <a href="#/assessments" onClick={(e) => { e.preventDefault(); navigate('#/assessments'); }} className="flex min-h-11 items-center justify-between border-t border-white/[0.07] px-4 text-xs font-medium text-[#5CD8B4] hover:bg-white/[0.035]">
              All assessments <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="rounded-2xl border border-[#5CD8B5]/15 bg-[#5CD8B5]/[0.045] p-4">
            <p className="text-xs font-semibold text-[#7CEBD0]">Cumulative GWA</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-white tabular-nums">{formatGwa(cumulativeGwa.gwa, decimals)}</p>
            <p className="mt-1 text-xs text-[#A1A1AA]">Across saved final grades from all semesters.</p>
          </div>
        </section>
      </div>

      {selectedSemester && (
        <SubjectModal
          open={subjectModalOpen}
          onClose={() => setSubjectModalOpen(false)}
          semesterId={selectedSemester.id}
          onCreated={(subject) => navigate(`#/subjects/${subject.id}`)}
        />
      )}
    </div>
  );
}
