import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { calculateGwaSummary, roundTo2 } from '@/services/calculations';
import {
  TERM_OPTIONS,
  TERM_SHORT_LABELS,
  formatGwa,
  formatNumericGrade,
} from '@/services/constants';
import { useRouter } from '@/state/RouterContext';
import type { GwaDecimals, Semester, Subject } from '@/types/gradi';

export function HistoryView({
  semesters,
  allSubjects,
  decimals,
  leftSemId,
  rightSemId,
  onLeftSemChange,
  onRightSemChange,
}: {
  semesters: Semester[];
  allSubjects: Subject[];
  decimals: GwaDecimals;
  leftSemId: string;
  rightSemId: string;
  onLeftSemChange: (id: string) => void;
  onRightSemChange: (id: string) => void;
}) {
  const { navigate } = useRouter();

  const cumulative = useMemo(
    () => calculateGwaSummary(allSubjects),
    [allSubjects],
  );

  const semesterSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        semester: Semester;
        gwaSummary: ReturnType<typeof calculateGwaSummary>;
        totalUnits: number;
      }
    >();
    for (const sem of semesters) {
      const subjs = allSubjects.filter((s) => s.semester_id === sem.id);
      map.set(sem.id, {
        semester: sem,
        gwaSummary: calculateGwaSummary(subjs),
        totalUnits: roundTo2(
          subjs.reduce((sum, s) => sum + Number(s.units), 0),
        ),
      });
    }
    return map;
  }, [semesters, allSubjects]);

  const groupedByYear = useMemo(() => {
    const groups = new Map<string, Semester[]>();
    for (const sem of semesters) {
      const list = groups.get(sem.academic_year) ?? [];
      list.push(sem);
      groups.set(sem.academic_year, list);
    }
    return Array.from(groups.entries()).sort((a, b) =>
      b[0].localeCompare(a[0]),
    );
  }, [semesters]);

  const leftSum = semesterSummaries.get(leftSemId);
  const rightSum = semesterSummaries.get(rightSemId);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gradi-hero-glow rounded-2xl p-5">
          <span className="text-xs font-medium text-[#5CD8B4]">Cumulative GWA</span>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {formatGwa(cumulative.gwa, decimals)}
          </div>
        </div>

        <div className="gradi-card p-5">
          <span className="text-xs font-medium text-[#A1A1AA]">Units included in GWA</span>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {cumulative.countedUnits}
          </div>
        </div>

        <div className="gradi-card p-5">
          <span className="text-xs font-medium text-[#A1A1AA]">Semesters</span>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {semesters.length}
          </div>
        </div>

        <div className="gradi-card p-5">
          <span className="text-xs font-medium text-[#A1A1AA]">Subjects</span>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {allSubjects.length}
          </div>
        </div>
      </div>

      <div className="gradi-card p-5 space-y-4">
        <h3 className="text-base font-semibold text-white">
          Compare semesters
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              label: 'Semester A',
              val: leftSemId,
              setVal: onLeftSemChange,
              sum: leftSum,
            },
            {
              label: 'Semester B',
              val: rightSemId,
              setVal: onRightSemChange,
              sum: rightSum,
            },
          ].map((side, idx) => (
            <div
              key={idx}
              className="rounded-xl bg-[#1E1E24] border border-[#26262C] p-4 space-y-3"
            >
              <select
                aria-label={`Select ${side.label}`}
                value={side.val}
                onChange={(e) => side.setVal(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#141418] border border-[#26262C] px-3 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.academic_year} · {TERM_SHORT_LABELS[s.term]} (
                    {s.status === 'active' ? 'Current' : 'Past'})
                  </option>
                ))}
              </select>

              {side.sum && (
                <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                  <div>
                    <span className="text-[11px] text-[#71717A] block">
                      Semester GWA
                    </span>
                    <span className="text-xl font-bold text-[#5CD8B4]">
                      {formatGwa(side.sum.gwaSummary.gwa, decimals)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#71717A] block">
                      Units included in GWA
                    </span>
                    <span className="text-lg font-semibold text-white">
                      {side.sum.gwaSummary.countedUnits}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-[#71717A] block">
                      Subjects
                    </span>
                    <span className="text-lg font-semibold text-white">
                      {side.sum.gwaSummary.items.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-base font-semibold text-white">
          Timeline
        </h3>

        {groupedByYear.map(([year, yearSemesters]) => (
          <div key={year} className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5CD8B4]">
              <Layers className="h-3.5 w-3.5" />
              <span className="tabular-nums">Academic Year {year}</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {yearSemesters.map((sem) => {
                const summary = semesterSummaries.get(sem.id);
                if (!summary) return null;
                const termLabel =
                  TERM_OPTIONS.find((t) => t.value === sem.term)?.label ??
                  sem.term;

                return (
                  <div key={sem.id} className="gradi-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#26262C]">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-base font-semibold text-white">
                          {termLabel}
                        </h4>
                        {sem.status === 'active' ? (
                          <StatusBadge
                            variant="emerald"
                            icon="check"
                            label="Active"
                          />
                        ) : (
                          <StatusBadge
                            variant="muted"
                            icon="archive"
                            label="Past"
                          />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm tabular-nums">
                        <span className="text-[#A1A1AA]">
                          Total units:{' '}
                          <strong className="text-white">
                            {summary.totalUnits}
                          </strong>
                        </span>
                        <span className="text-[#A1A1AA]">
                          Counted:{' '}
                          <strong className="text-white">
                            {summary.gwaSummary.countedUnits}
                          </strong>
                        </span>
                        <span className="text-[#A1A1AA]">
                          Semester GWA:{' '}
                          <strong className="text-[#5CD8B4]">
                            {formatGwa(summary.gwaSummary.gwa, decimals)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {summary.gwaSummary.items.length === 0 ? (
                      <p className="text-xs text-[#71717A]">
                        No subjects recorded for this term.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {summary.gwaSummary.items.map((item) => (
                          <a
                            key={item.subject.id}
                            href={`#/subjects/${item.subject.id}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`#/subjects/${item.subject.id}`);
                            }}
                            className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#1A1A20] hover:bg-[#27272F] transition-colors duration-150"
                          >
                            <span className="text-xs font-medium text-white">
                              {item.subject.code}
                            </span>
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                item.subject.final_status
                                  ? 'text-[#FBBF24]'
                                  : item.subject.final_grade !== null
                                    ? 'text-[#5CD8B4]'
                                    : 'text-[#71717A]'
                              }`}
                            >
                              {item.subject.final_status
                                ? item.subject.final_status
                                : item.subject.final_grade !== null
                                  ? formatNumericGrade(
                                      item.subject.final_grade,
                                    )
                                  : '—'}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
