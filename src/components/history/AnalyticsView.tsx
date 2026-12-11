import React, { useMemo } from 'react';
import { Award, BookOpen, CheckCircle2, TrendingUp } from 'lucide-react';
import {
  GwaTrendLineChart,
  SubjectPerformanceBarChart,
} from '@/components/ui/Charts';
import { RadialGauge } from '@/components/ui/VisualMeters';
import {
  calculateGwaSummary,
  computeSubjectStanding,
  roundTo2,
} from '@/services/calculations';
import { TERM_SHORT_LABELS, formatNumericGrade } from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import type { TermType } from '@/types/gradi';

export function AnalyticsView() {
  const { navigate } = useRouter();
  const { snapshot, selectedSemester, selectedSemesterSubjects } =
    useAppState();

  const semesters = snapshot?.semesters ?? [];
  const allSubjects = snapshot?.subjects ?? [];
  const decimals = snapshot?.profile.gwa_decimals ?? 2;

  const trendPoints = useMemo(() => {
    const termOrder: Record<TermType, number> = {
      '1st': 1,
      '2nd': 2,
      midyear: 3,
    };
    return [...semesters]
      .sort((a, b) => {
        if (a.academic_year !== b.academic_year) {
          return a.academic_year.localeCompare(b.academic_year);
        }
        return termOrder[a.term] - termOrder[b.term];
      })
      .map((s) => {
        const subjs = allSubjects.filter((x) => x.semester_id === s.id);
        const sum = calculateGwaSummary(subjs);
        return {
          id: s.id,
          label: `${s.academic_year.slice(2, 4)}-${s.academic_year.slice(7, 9)} ${TERM_SHORT_LABELS[s.term]}`,
          gwa: sum.gwa,
        };
      })
      .filter((p): p is { id: string; label: string; gwa: number } =>
        Boolean(p.gwa !== null && p.gwa !== undefined),
      );
  }, [semesters, allSubjects]);

  const metrics = useMemo(() => {
    const numericGrades = allSubjects
      .filter((s) => s.final_status === null && s.final_grade !== null)
      .map((s) => s.final_grade!);

    const highestGrade =
      numericGrades.length > 0 ? Math.min(...numericGrades) : null;
    const lowestGrade =
      numericGrades.length > 0 ? Math.max(...numericGrades) : null;

    const completedUnits = roundTo2(
      allSubjects
        .filter(
          (s) =>
            s.final_status === null &&
            s.final_grade !== null &&
            s.final_grade <= 3.0,
        )
        .reduce((sum, s) => sum + Number(s.units), 0),
    );

    const activeAssessments = (snapshot?.assessments ?? []).filter((a) =>
      selectedSemesterSubjects.some((s) => s.id === a.subject_id),
    );
    const completionPct =
      activeAssessments.length > 0
        ? Math.round(
            (activeAssessments.filter((a) => a.is_completed).length /
              activeAssessments.length) *
              100,
          )
        : 0;

    const currentBarData = selectedSemesterSubjects
      .filter((s) => s.tracking_mode === 'assessments')
      .map((s) => {
        const cats = (snapshot?.categories ?? []).filter(
          (c) => c.subject_id === s.id,
        );
        const items = (snapshot?.assessments ?? []).filter(
          (a) => a.subject_id === s.id,
        );
        const standing = computeSubjectStanding(s, cats, items);
        return {
          id: s.id,
          code: s.code,
          name: s.name,
          percentage: standing.currentAverage,
        };
      });

    return {
      highestGrade,
      lowestGrade,
      completedUnits,
      completionPct,
      currentBarData,
    };
  }, [allSubjects, snapshot, selectedSemesterSubjects]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="gradi-hero-glow rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#5CD8B4]">Best subject grade</span>
            <Award className="h-4 w-4 text-[#5CD8B4]" />
          </div>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {formatNumericGrade(metrics.highestGrade)}
          </div>
        </div>

        <div className="gradi-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Most room to improve</span>
            <TrendingUp className="h-4 w-4 text-[#71717A]" />
          </div>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {formatNumericGrade(metrics.lowestGrade)}
          </div>
        </div>

        <div className="gradi-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#A1A1AA]">Units completed</span>
            <BookOpen className="h-4 w-4 text-[#71717A]" />
          </div>
          <div className="text-3xl font-bold text-white tabular-nums mt-2">
            {metrics.completedUnits}
          </div>
        </div>

        <div className="gradi-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-[#A1A1AA]">
                Assessments done
              </span>
            </div>
            <div className="text-3xl font-bold text-white tabular-nums mt-2">
              {metrics.completionPct}%
            </div>
          </div>
          <RadialGauge
            percent={metrics.completionPct}
            size={54}
            strokeWidth={5}
            label={<CheckCircle2 className="h-4 w-4 text-[#5CD8B4]" />}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="gradi-card p-5 space-y-3">
          <h3 className="text-base font-semibold text-white">GWA over time</h3>
          <GwaTrendLineChart points={trendPoints} decimals={decimals} />
        </div>

        <div className="gradi-card p-5 space-y-3">
          <h3 className="text-base font-semibold text-white">
            Subject performance
          </h3>
          <SubjectPerformanceBarChart
            data={metrics.currentBarData}
            onSelectSubject={(id) => navigate(`#/subjects/${id}`)}
          />
        </div>
      </div>
    </div>
  );
}
