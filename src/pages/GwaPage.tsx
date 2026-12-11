import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Edit2,
  Info,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import * as api from '@/api/gradiApi';
import { ManualGradeModal } from '@/components/modals/ManualGradeModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { RadialGauge } from '@/components/ui/VisualMeters';
import { calculateGwaSummary } from '@/services/calculations';
import {
  NON_NUMERIC_STATUSES,
  TERM_SHORT_LABELS,
  VALID_NUMERIC_GRADES,
  formatGwa,
  formatNumericGrade,
  formatUnits,
} from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import type { NonNumericStatus, Subject } from '@/types/gradi';

type WhatIfOverrideMap = Record<
  string,
  { grade: number | null; status: NonNumericStatus | null }
>;

export function GwaPage() {
  const { navigate } = useRouter();
  const {
    session,
    snapshot,
    selectedSemester,
    selectSemester,
    refreshWorkspace,
    showToast,
  } = useAppState();

  const [whatIfEnabled, setWhatIfEnabled] = useState(false);
  const [whatIfOverrides, setWhatIfOverrides] = useState<WhatIfOverrideMap>({});
  const [manualModalSubject, setManualModalSubject] = useState<Subject | null>(
    null,
  );

  useEffect(() => {
    if (!whatIfEnabled) {
      setWhatIfOverrides({});
    }
  }, [whatIfEnabled]);

  const semesters = snapshot?.semesters ?? [];
  const allSubjects = snapshot?.subjects ?? [];
  const decimals = snapshot?.profile.gwa_decimals ?? 2;

  const semesterSubjects = useMemo(() => {
    if (!selectedSemester) return [];
    return allSubjects.filter((s) => s.semester_id === selectedSemester.id);
  }, [allSubjects, selectedSemester]);

  const savedSemesterGwa = useMemo(
    () => calculateGwaSummary(semesterSubjects),
    [semesterSubjects],
  );

  const savedCumulativeGwa = useMemo(
    () => calculateGwaSummary(allSubjects),
    [allSubjects],
  );

  const whatIfSemesterGwa = useMemo(
    () =>
      calculateGwaSummary(
        semesterSubjects,
        whatIfEnabled ? whatIfOverrides : undefined,
      ),
    [semesterSubjects, whatIfEnabled, whatIfOverrides],
  );

  const whatIfCumulativeGwa = useMemo(
    () =>
      calculateGwaSummary(
        allSubjects,
        whatIfEnabled ? whatIfOverrides : undefined,
      ),
    [allSubjects, whatIfEnabled, whatIfOverrides],
  );

  const handleToggleIncludeInGwa = async (subject: Subject) => {
    if (!session?.user.id) return;
    await api.updateSubject(session.user.id, subject.id, {
      counts_in_gwa: !subject.counts_in_gwa,
    });
    await refreshWorkspace();
    showToast(
      'info',
      !subject.counts_in_gwa
        ? `${subject.code} included in GWA`
        : `${subject.code} excluded from GWA`,
    );
  };

  const handleWhatIfChange = (subjectId: string, rawVal: string) => {
    if (!rawVal) {
      setWhatIfOverrides((prev) => {
        const next = { ...prev };
        delete next[subjectId];
        return next;
      });
      return;
    }
    if (NON_NUMERIC_STATUSES.includes(rawVal as NonNumericStatus)) {
      setWhatIfOverrides((prev) => ({
        ...prev,
        [subjectId]: { grade: null, status: rawVal as NonNumericStatus },
      }));
      return;
    }
    const num = Number(rawVal);
    setWhatIfOverrides((prev) => ({
      ...prev,
      [subjectId]: { grade: num, status: null },
    }));
  };

  if (!selectedSemester || semesters.length === 0) {
    return (
      <EmptyState
        icon={<Calculator className="h-6 w-6" />}
        title="No semesters yet"
        description="Create a semester and add subjects to calculate your semester and cumulative GWA."
        actionLabel="Manage semesters"
        onAction={() => navigate('#/semesters')}
      />
    );
  }

  const totalUnitsAll =
    savedSemesterGwa.countedUnits + savedSemesterGwa.uncountedUnits;
  const countedPct =
    totalUnitsAll > 0
      ? Math.round((savedSemesterGwa.countedUnits / totalUnitsAll) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Choose semester for GWA"
          value={selectedSemester.id}
          onChange={(e) => selectSemester(e.target.value)}
          className="min-h-[42px] rounded-full bg-[#141418] border border-[#26262C] px-4 text-sm font-medium text-white focus:outline-none focus:border-[#5CD8B4]"
        >
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {s.academic_year} · {TERM_SHORT_LABELS[s.term]} (
              {s.status === 'active' ? 'Current' : 'Past'})
            </option>
          ))}
        </select>

        <button
          type="button"
          role="switch"
          aria-checked={whatIfEnabled}
          onClick={() => setWhatIfEnabled((v) => !v)}
          className={`min-h-[42px] px-4 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors duration-150 ${
            whatIfEnabled
              ? 'bg-[#5CD8B4] border-[#5CD8B4] text-[#07080A]'
              : 'bg-[#141418] border-[#26262C] text-white hover:bg-[#1E1E24]'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          <span>Try possible grades</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="gradi-hero-glow rounded-2xl p-6 flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-medium text-[#5CD8B4]">
              Semester GWA
            </span>
            <div className="text-5xl font-bold text-white tabular-nums mt-1 leading-none">
              {formatGwa(savedSemesterGwa.gwa, decimals)}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#1E1E24] text-xs font-medium text-white tabular-nums">
                Cumulative {formatGwa(savedCumulativeGwa.gwa, decimals)}
              </span>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {formatUnits(savedCumulativeGwa.countedUnits)} total
              </span>
            </div>
          </div>
          <RadialGauge
            percent={countedPct}
            size={76}
            strokeWidth={6}
            label={<span className="text-sm">{countedPct}%</span>}
          />
        </div>

        <div className="gradi-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">
              Units included in GWA
            </span>
            <span className="text-xs text-[#71717A] tabular-nums">
              {savedSemesterGwa.countedSubjectCount} of{' '}
              {savedSemesterGwa.items.length} subjects
            </span>
          </div>
          <div className="flex items-baseline gap-3 tabular-nums">
            <span className="text-4xl font-bold text-white">
              {formatUnits(savedSemesterGwa.countedUnits)}
            </span>
            {savedSemesterGwa.uncountedUnits > 0 && (
              <span className="text-xs text-[#71717A]">
                ({formatUnits(savedSemesterGwa.uncountedUnits)} excluded)
              </span>
            )}
          </div>
          <div className="h-2.5 rounded-full bg-[#1E1E24] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#5CD8B4] transition-all duration-300"
              style={{ width: `${countedPct}%` }}
            />
          </div>
        </div>
      </div>

      {whatIfEnabled && (
        <div className="rounded-2xl bg-[#5CD8B4]/10 border border-[#5CD8B4]/30 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              <span className="text-[11px] font-medium text-[#5CD8B4] block">
                Semester GWA preview
              </span>
              <span className="text-2xl font-bold text-white tabular-nums">
                {formatGwa(whatIfSemesterGwa.gwa, decimals)}
              </span>
            </div>
            <div className="h-8 w-px bg-[#5CD8B4]/25" />
            <div>
              <span className="text-[11px] text-[#A1A1AA] block">
                Cumulative GWA preview
              </span>
              <span className="text-2xl font-bold text-[#5CD8B4] tabular-nums">
                {formatGwa(whatIfCumulativeGwa.gwa, decimals)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWhatIfOverrides({})}
            className="min-h-[38px] px-3.5 rounded-full bg-[#141418] border border-[#26262C] text-xs font-medium text-white hover:text-[#5CD8B4] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset preview</span>
          </button>
        </div>
      )}

      {/* Subject List */}
      {semesterSubjects.length === 0 ? (
        <EmptyState
          icon={<Calculator className="h-6 w-6" />}
          title="No subjects in this semester"
          description="Add subjects to see how each one contributes to your GWA."
          actionLabel="Go to Subjects"
          onAction={() => navigate('#/subjects')}
        />
      ) : (
        <div className="space-y-3">
          {savedSemesterGwa.items.map((item) => {
            const { subject } = item;
            const override = whatIfOverrides[subject.id];
            const whatIfSelectValue = override
              ? override.status ??
                (override.grade !== null ? override.grade.toFixed(2) : '')
              : '';

            return (
              <div
                key={subject.id}
                className="gradi-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <a
                    href={`#/subjects/${subject.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`#/subjects/${subject.id}`);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#5CD8B4]/12 text-xs font-semibold text-[#5CD8B4] shrink-0"
                  >
                    {subject.code}
                  </a>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {subject.name}
                    </div>
                    <div className="text-xs text-[#71717A] tabular-nums">
                      {formatUnits(subject.units)} ·{' '}
                      {subject.final_grade_source === 'computed'
                        ? 'From scores'
                        : subject.final_grade_source === 'manual'
                          ? 'Manual'
                          : 'No grade'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex items-center gap-2 min-h-[38px] px-3 rounded-full bg-[#1E1E24] border border-[#26262C] cursor-pointer select-none text-xs font-medium text-white">
                    <input
                      type="checkbox"
                      checked={subject.counts_in_gwa}
                      onChange={() => handleToggleIncludeInGwa(subject)}
                      className="h-3.5 w-3.5 rounded accent-[#5CD8B4]"
                    />
                    <span>Include in GWA</span>
                  </label>

                  <div className="min-w-[64px] px-3 py-1.5 rounded-xl bg-[#1E1E24] text-center text-sm font-bold text-white tabular-nums">
                    {subject.final_status
                      ? subject.final_status
                      : subject.final_grade !== null
                        ? formatNumericGrade(subject.final_grade)
                        : '—'}
                  </div>

                  {subject.tracking_mode === 'manual' && (
                    <button
                      type="button"
                      onClick={() => setManualModalSubject(subject)}
                      className="min-h-[38px] px-3 rounded-full bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-xs font-medium text-[#5CD8B4] inline-flex items-center gap-1"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>
                        {subject.final_grade !== null || subject.final_status
                          ? 'Edit'
                          : 'Set grade'}
                      </span>
                    </button>
                  )}

                  {whatIfEnabled && (
                    <select
                      aria-label={`What-if grade for ${subject.code}`}
                      value={whatIfSelectValue}
                      onChange={(e) =>
                        handleWhatIfChange(subject.id, e.target.value)
                      }
                      className="min-h-[38px] rounded-full bg-[#1E1E24] border border-[#5CD8B4]/40 px-3 text-xs font-semibold text-[#5CD8B4] tabular-nums focus:outline-none focus:border-[#5CD8B4]"
                    >
                      <option value="">Use saved grade</option>
                      {VALID_NUMERIC_GRADES.map((g) => (
                        <option key={g} value={g.toFixed(2)}>
                          Try {g.toFixed(2)}
                        </option>
                      ))}
                      {NON_NUMERIC_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          Try {st}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {savedSemesterGwa.excludedItems.length > 0 && (
        <div className="gradi-card p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A1A1AA]">
            <Info className="h-4 w-4 text-[#60A5FA]" />
            <span>Not counted in GWA</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedSemesterGwa.excludedItems.map((ex) => (
              <span
                key={ex.subject.id}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1E1E24] border border-[#26262C] text-xs text-[#A1A1AA]"
              >
                <strong className="text-white">{ex.subject.code}</strong>
                <span>· {ex.exclusionReason}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <ManualGradeModal
        open={Boolean(manualModalSubject)}
        onClose={() => setManualModalSubject(null)}
        subject={manualModalSubject}
      />
    </div>
  );
}
