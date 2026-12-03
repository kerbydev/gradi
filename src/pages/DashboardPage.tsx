import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calculator,
  CalendarPlus,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
  Sparkles,
} from 'lucide-react';
import { SemesterModal } from '@/components/modals/SemesterModal';
import { SubjectModal } from '@/components/modals/SubjectModal';
import { SubjectPerformanceBarChart } from '@/components/ui/Charts';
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
        <div className="py-6">
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="Create your first semester"
            description="Welcome to Gradi! Set up your current school term to add subjects, log quiz and exam scores, and see your live GWA."
            actionLabel="Create semester"
            onAction={() => setSemesterModalOpen(true)}
            secondaryContent={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-left pt-2">
                {[
                  {
                    label: 'Manage semesters',
                    href: '#/semesters',
                    icon: <CalendarPlus className="h-4 w-4 text-[#5CD8B4]" />,
                  },
                  {
                    label: 'Manage subjects',
                    href: '#/subjects',
                    icon: <BookOpen className="h-4 w-4 text-[#5CD8B4]" />,
                  },
                  {
                    label: 'Tasks & Deadlines',
                    href: '#/assessments',
                    icon: <Clock className="h-4 w-4 text-[#5CD8B4]" />,
                  },
                  {
                    label: 'Calculate GWA',
                    href: '#/gwa',
                    icon: <Calculator className="h-4 w-4 text-[#5CD8B4]" />,
                  },
                ].map((shortcut) => (
                  <a
                    key={shortcut.href}
                    href={shortcut.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(shortcut.href);
                    }}
                    className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] flex items-center gap-2.5 text-xs sm:text-sm font-medium text-white transition-colors duration-150"
                  >
                    {shortcut.icon}
                    <span>{shortcut.label}</span>
                  </a>
                ))}
              </div>
            }
          />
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
    <div className="space-y-8">
      {/* Minimal Greeting + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-semibold text-white">
          Hi, {firstName}
        </h2>

        <button
          type="button"
          onClick={() => setSubjectModalOpen(true)}
          className="min-h-[42px] px-4.5 rounded-full bg-gradient-to-r from-[#6AE2BF] to-[#44C29E] hover:from-[#7CEBD0] hover:to-[#56CFA9] text-[#060709] text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_18px_rgba(92,216,180,0.22)] active:scale-[0.98] transition-all duration-150"
        >
          <Plus className="h-4 w-4" />
          <span>Add subject</span>
        </button>
      </div>

      {/* 2 Spacious Hero Cards */}
      <section
        aria-label="Semester overview"
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
      >
        <div className="gradi-hero-glow rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5CD8B4]">
              Semester GWA
            </span>
            {selectedSemester && (
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {selectedSemester.academic_year} ·{' '}
                {TERM_SHORT_LABELS[selectedSemester.term]}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="text-5xl font-bold tracking-tight text-white tabular-nums leading-none">
              {formatGwa(semesterGwa.gwa, decimals)}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.06] text-xs font-medium text-white tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-[#5CD8B4]" />
                <span>All-time {formatGwa(cumulativeGwa.gwa, decimals)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.06] text-xs font-medium text-[#A1A1AA] tabular-nums">
                {formatUnits(totalUnits)}
              </span>
            </div>
          </div>
        </div>

        <div className="gradi-card p-6 flex items-center justify-between gap-5">
          <div className="space-y-4">
            <div>
              <span className="text-xs font-medium text-[#A1A1AA] block">
                Progress
              </span>
              <div className="text-3xl font-bold text-white tabular-nums mt-1">
                {assessmentStats.completed}
                <span className="text-lg font-medium text-[#71717A]">
                  /{assessmentStats.total} tasks
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('#/subjects')}
                className="min-h-[36px] px-3 rounded-full bg-[#1E1E24] hover:bg-[#27272F] text-xs font-medium text-white inline-flex items-center gap-1.5 tabular-nums transition-colors duration-150"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#5CD8B4]" />
                <span>{selectedSemesterSubjects.length} classes</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('#/assessments')}
                className={`min-h-[36px] px-3 rounded-full text-xs font-medium inline-flex items-center gap-1.5 tabular-nums transition-colors duration-150 ${
                  assessmentStats.overdueCount > 0
                    ? 'bg-[#F87171]/15 text-[#F87171] hover:bg-[#F87171]/25'
                    : 'bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-white'
                }`}
              >
                {assessmentStats.overdueCount > 0 ? (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>
                      {assessmentStats.overdueCount} late · {dueNextCount} due
                    </span>
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5 text-[#5CD8B4]" />
                    <span>{dueNextCount} due</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <RadialGauge
            percent={completionRatio}
            size={84}
            strokeWidth={7}
            label={<span className="text-base">{completionRatio}%</span>}
          />
        </div>
      </section>

      {/* Visual Subject Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">My subjects</h2>
          <a
            href="#/subjects"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/subjects');
            }}
            className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6] inline-flex items-center gap-1"
          >
            <span>View all</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {subjectCardsData.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title="No subjects yet"
            description="Add your classes for this term to get started."
            actionLabel="Add subject"
            onAction={() => setSubjectModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjectCardsData.map(({ subject, standing }) => {
              const pct = standing.currentAverage;
              const barPct =
                subject.tracking_mode === 'assessments'
                  ? Math.min(100, Math.max(0, pct ?? 0))
                  : subject.final_grade !== null
                    ? 100
                    : 0;

              return (
                <a
                  key={subject.id}
                  href={`#/subjects/${subject.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`#/subjects/${subject.id}`);
                  }}
                  className="gradi-card p-5 flex flex-col justify-between gap-4 hover:-translate-y-[1px] hover:border-[#5CD8B4]/40 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1.5">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#5CD8B4]/12 border border-[#5CD8B4]/20 text-xs font-semibold text-[#5CD8B4]">
                        {subject.code}
                      </span>
                      <h3 className="text-base font-semibold text-white group-hover:text-[#5CD8B4] transition-colors duration-150 truncate">
                        {subject.name}
                      </h3>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-xl font-bold text-white">
                        {subject.tracking_mode === 'assessments'
                          ? pct !== null
                            ? `${pct.toFixed(0)}%`
                            : '—'
                          : subject.final_status ??
                            (subject.final_grade !== null
                              ? formatNumericGrade(subject.final_grade)
                              : '—')}
                      </div>
                      {subject.tracking_mode === 'assessments' &&
                        (subject.final_status || subject.final_grade !== null) && (
                          <span className="text-xs font-semibold text-[#5CD8B4]">
                            {subject.final_status ??
                              formatNumericGrade(subject.final_grade)}
                          </span>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#78E6C6] to-[#3BB896] transition-all duration-300"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-[#71717A] tabular-nums shrink-0">
                      {subject.tracking_mode === 'assessments'
                        ? `${standing.completedAssessments}/${standing.totalAssessments}`
                        : formatUnits(subject.units)}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Visual Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="gradi-card p-6 space-y-3">
          <h2 className="text-base font-semibold text-white">Averages</h2>
          <SubjectPerformanceBarChart
            data={subjectCardsData
              .filter((d) => d.subject.tracking_mode === 'assessments')
              .map((d) => ({
                id: d.subject.id,
                code: d.subject.code,
                name: d.subject.name,
                percentage: d.standing.currentAverage,
              }))}
            onSelectSubject={(id) => navigate(`#/subjects/${id}`)}
          />
        </div>

        <div className="gradi-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Up next</h2>
            <a
              href="#/assessments"
              onClick={(e) => {
                e.preventDefault();
                navigate('#/assessments');
              }}
              className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6] inline-flex items-center gap-1"
            >
              <span>See all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>

          {assessmentStats.upcoming14.length === 0 ? (
            <div className="rounded-xl bg-[#1E1E24] px-4 py-4 text-xs text-[#A1A1AA] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#5CD8B4]" />
              <span>All caught up!</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {assessmentStats.upcoming14.slice(0, 3).map((item) => (
                <a
                  key={item.id}
                  href={`#/subjects/${item.subjectId}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`#/subjects/${item.subjectId}`);
                  }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] transition-colors duration-150"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        item.overdue ? 'bg-[#F87171]' : 'bg-[#FBBF24]'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#71717A]">
                        {item.subjectCode}
                      </p>
                    </div>
                  </div>
                  <StatusBadge
                    variant={item.overdue ? 'red' : 'amber'}
                    icon="none"
                    label={formatDueLabel(item.dueDate)}
                  />
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {selectedSemester && (
        <SubjectModal
          open={subjectModalOpen}
          onClose={() => setSubjectModalOpen(false)}
          semesterId={selectedSemester.id}
        />
      )}
    </div>
  );
}
