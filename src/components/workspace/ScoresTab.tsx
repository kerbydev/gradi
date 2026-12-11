import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit2,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { RadialGauge } from '@/components/ui/VisualMeters';
import {
  computeAssessmentPercentage,
  getEqualAssessmentShares,
} from '@/services/calculations';
import type {
  Assessment,
  AssessmentCategory,
  Subject,
  SubjectStanding,
} from '@/types/gradi';

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function ScoresTab({
  subject,
  categories,
  assessments,
  standing,
  onGoToFinalTab,
  onEditSubject,
  onAddCategory,
  onEditCategory,
  onDeleteCategory,
  onAddAssessment,
  onEditAssessment,
  onDeleteAssessment,
}: {
  subject: Subject;
  categories: AssessmentCategory[];
  assessments: Assessment[];
  standing: SubjectStanding;
  onGoToFinalTab: () => void;
  onEditSubject: () => void;
  onAddCategory: () => void;
  onEditCategory: (cat: AssessmentCategory) => void;
  onDeleteCategory: (cat: AssessmentCategory) => void;
  onAddAssessment: (categoryId: string | null) => void;
  onEditAssessment: (assessment: Assessment) => void;
  onDeleteAssessment: (assessment: Assessment) => void;
}) {
  if (subject.tracking_mode === 'manual') {
    return (
      <EmptyState
        icon={<CheckCircle2 className="h-6 w-6" />}
        title="Manual grading enabled"
        description="This subject is set to manual final grade entry instead of individual quizzes and exams. Save your final grade directly or switch to assessment tracking."
        actionLabel="Go to Final Grade & Scale"
        onAction={onGoToFinalTab}
        secondaryContent={
          <button
            type="button"
            onClick={onEditSubject}
            className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6] underline underline-offset-2"
          >
            Switch to assessment tracking
          </button>
        }
      />
    );
  }

  const today = todayIso();
  const totalBarBasis = Math.max(100, standing.configuredWeight);
  const greenSegPct = (standing.completedWeight / totalBarBasis) * 100;
  const amberSegPct = (standing.remainingWeight / totalBarBasis) * 100;
  const graySegPct = Math.max(0, 100 - greenSegPct - amberSegPct);

  return (
    <div className="space-y-6">
      {/* Visual Standing Card */}
      <div className="gradi-hero-glow rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <RadialGauge
              percent={standing.currentAverage ?? 0}
              size={72}
              strokeWidth={7}
              tone={standing.currentAverage !== null ? 'emerald' : 'muted'}
              label={
                <span className="text-sm">
                  {standing.currentAverage !== null
                    ? `${standing.currentAverage.toFixed(0)}%`
                    : '—'}
                </span>
              }
            />
            <div>
              <span className="text-xs font-medium text-[#5CD8B4]">
                Average on scored work
              </span>
              <div className="text-2xl font-bold text-white tabular-nums mt-0.5">
                {standing.currentAverage !== null
                  ? `${standing.currentAverage.toFixed(2)}%`
                  : 'No scores yet'}
              </div>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                {standing.earnedContribution.toFixed(1)}% already added to your final grade
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:w-auto w-full">
            <div className="rounded-xl bg-[#141418]/90 border border-[#26262C] px-3.5 py-2.5">
              <span className="block text-[11px] text-[#71717A]">
                Grade weight done / remaining
              </span>
              <span className="text-sm font-semibold text-white tabular-nums">
                {standing.completedWeight}% · {standing.remainingWeight}%
              </span>
            </div>
            <div className="rounded-xl bg-[#141418]/90 border border-[#26262C] px-3.5 py-2.5">
              <span className="block text-[11px] text-[#71717A]">
                Estimated final percentage
              </span>
              <span className="text-sm font-semibold text-[#5CD8B4] tabular-nums">
                {standing.projectedPercentage !== null
                  ? `${standing.projectedPercentage.toFixed(2)}%`
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div
            className="h-3 rounded-full bg-[#1E1E24] overflow-hidden flex"
            aria-label="Weight breakdown bar"
          >
            {greenSegPct > 0 && (
              <div
                className="h-full bg-[#5CD8B4] transition-all duration-300"
                style={{ width: `${greenSegPct}%` }}
              />
            )}
            {amberSegPct > 0 && (
              <div
                className="h-full bg-[#FBBF24] transition-all duration-300"
                style={{ width: `${amberSegPct}%` }}
              />
            )}
            {graySegPct > 0 && (
              <div
                className="h-full bg-[#3A3A44] transition-all duration-300"
                style={{ width: `${graySegPct}%` }}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#A1A1AA] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#5CD8B4]" />
              Completed: {standing.completedWeight}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
              Remaining: {standing.remainingWeight}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#3A3A44]" />
              Open: {standing.unconfiguredWeight}%
            </span>
          </div>
        </div>

        {standing.weightWarnings.length > 0 && (
          <div
            role="alert"
            className="rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 px-4 py-3 space-y-1 text-xs text-[#FBBF24]"
          >
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>Check your grading weights</span>
            </div>
            {standing.weightWarnings.map((w, idx) => (
              <p key={idx} className="text-[#FDE68A] pl-6">
                {w}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Categories & Assessments */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-white">
            Scores & assessments
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAddCategory}
              className="min-h-[40px] px-3.5 rounded-full bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors duration-150"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[#5CD8B4]" />
              <span>Add grade group</span>
            </button>
            <button
              type="button"
              onClick={() => onAddAssessment(categories[0]?.id ?? null)}
              className="min-h-[40px] px-3.5 rounded-full bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add assessment</span>
            </button>
          </div>
        </div>

        {categories.length === 0 && assessments.length === 0 ? (
          <EmptyState
            icon={<Plus className="h-6 w-6" />}
            title="Ready for your first score or upcoming exam"
            description="Add a quiz, lab, or exam right away — Gradi will help set up a group for you in the same step."
            actionLabel="Add first assessment"
            onAction={() => onAddAssessment(null)}
          />
        ) : (
          <div className="space-y-4">
            {categories.map((cat) => {
              const catAssessments = assessments.filter(
                (a) => a.category_id === cat.id,
              );
              const catSummary = standing.categorySummaries[cat.id];

              return (
                <div key={cat.id} className="gradi-card p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26262C]">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm sm:text-base font-semibold text-white">
                        {cat.name}
                      </h4>
                      {subject.weighting_mode === 'category' && (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#5CD8B4]/12 text-[#5CD8B4] font-semibold tabular-nums">
                          {cat.weight}% of subject
                        </span>
                      )}
                      {subject.weighting_mode === 'category' &&
                        catSummary?.currentAverage !== null && (
                          <span className="text-xs text-[#A1A1AA] tabular-nums">
                            · {catSummary.currentAverage.toFixed(0)}% avg
                          </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAddAssessment(cat.id)}
                        className="min-h-[36px] px-2.5 rounded-lg bg-[#1E1E24] hover:bg-[#27272F] text-xs font-medium text-[#5CD8B4] inline-flex items-center gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        aria-label={`Edit grade group ${cat.name}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#1E1E24]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat)}
                        aria-label={`Delete grade group ${cat.name}`}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#1E1E24]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {subject.weighting_mode === 'category' && catAssessments.length > 0 &&
                    catAssessments.every((assessment) => assessment.weight === 0) && (
                      <p className="text-xs text-[#71717A]">
                        {catAssessments.length === 2
                          ? `These two ${cat.name.toLowerCase()} share the category equally. Each counts for 50% of the ${cat.name} category; the category contributes ${cat.weight}% to your subject grade.`
                          : `These ${catAssessments.length} ${cat.name.toLowerCase()} share the category equally. The ${cat.name} category contributes ${cat.weight}% to your subject grade.`}
                      </p>
                    )}

                  {catAssessments.length === 0 ? (
                    <p className="text-xs text-[#71717A] py-2">
                      No items in this group yet. Click{' '}
                      <button
                        type="button"
                        onClick={() => onAddAssessment(cat.id)}
                        className="text-[#5CD8B4] hover:underline font-medium"
                      >
                        + Add
                      </button>{' '}
                      to record your first item.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {catAssessments.map((item, itemIndex) => {
                        const pct = computeAssessmentPercentage(item);
                        const isOverdue =
                          !item.is_completed &&
                          item.due_date !== null &&
                          item.due_date < today;

                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#1A1A20] hover:bg-[#1E1E24] transition-colors duration-150"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {item.is_completed ? (
                                <CheckCircle2 className="h-4 w-4 text-[#5CD8B4] shrink-0" />
                              ) : isOverdue ? (
                                <AlertCircle className="h-4 w-4 text-[#F87171] shrink-0" />
                              ) : (
                                <Clock className="h-4 w-4 text-[#FBBF24] shrink-0" />
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="text-sm font-medium text-white truncate">
                                  {item.name}
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <div className="w-20 h-1.5 rounded-full bg-[#26262C] overflow-hidden shrink-0">
                                    <div
                                      className={`h-full rounded-full ${
                                        pct !== null
                                          ? 'bg-[#5CD8B4]'
                                          : isOverdue
                                            ? 'bg-[#F87171]/60'
                                            : 'bg-[#3A3A44]'
                                      }`}
                                      style={{
                                        width: `${pct !== null ? Math.max(6, pct) : 0}%`,
                                      }}
                                    />
                                  </div>
                                  <span className="text-[11px] text-[#71717A] tabular-nums truncate">
                                    {subject.weighting_mode === 'category'
                                      ? `${catAssessments.every((assessment) => assessment.weight === 0)
                                          ? getEqualAssessmentShares(catAssessments.length)[itemIndex].toFixed(2).replace(/\.00$/, '')
                                          : item.weight === 0
                                            ? 'No share set'
                                            : `${item.weight}% of ${cat.name}`}`
                                      : `${item.weight}%`}
                                    {item.due_date ? ` · ${item.due_date}` : ''}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                              <div className="text-right tabular-nums">
                                <div className="text-sm font-semibold text-white">
                                  {pct !== null
                                    ? `${pct.toFixed(1)}%`
                                    : '—'}
                                </div>
                                {item.input_method === 'raw' &&
                                  item.score !== null &&
                                  item.total_points !== null && (
                                    <div className="text-[11px] text-[#71717A]">
                                      {item.score}/{item.total_points}
                                    </div>
                                  )}
                              </div>

                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => onEditAssessment(item)}
                                  aria-label={`Edit ${item.name}`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#27272F]"
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteAssessment(item)}
                                  aria-label={`Delete ${item.name}`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#27272F]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
