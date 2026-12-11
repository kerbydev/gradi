import React from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { RadialGauge } from '@/components/ui/VisualMeters';
import type {
  Assessment,
  SubjectStanding,
  TargetPlanResult,
} from '@/types/gradi';

export function PredictorTab({
  standing,
  targetPercent,
  onTargetChange,
  targetPlan,
  whatIfScores,
  onWhatIfScoreChange,
  onResetWhatIf,
  whatIfResult,
  projectedConvertedGrade,
}: {
  standing: SubjectStanding;
  targetPercent: string;
  onTargetChange: (val: string) => void;
  targetPlan: TargetPlanResult;
  whatIfScores: Record<string, string>;
  onWhatIfScoreChange: (id: string, val: string) => void;
  onResetWhatIf: () => void;
  whatIfResult: {
    projectedWithPace: number | null;
    projectedMinimumFloor: number;
    uncompletedWeighted: Array<{
      assessment: Assessment;
      effectiveWeight: number;
      categoryName: string;
    }>;
  };
  projectedConvertedGrade: number | null;
}) {
  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#5CD8B4]/12 border border-[#5CD8B4]/25 text-xs font-medium text-[#5CD8B4]">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Preview only — nothing here is saved</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Target Percentage Planner */}
        <div className="gradi-card p-5 space-y-4">
          <h3 className="text-base font-semibold text-white">
            What percentage are you aiming for?
          </h3>

          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '1.00 (96%)', val: '96' },
                { label: '1.25 (91%)', val: '91' },
                { label: '1.50 (86%)', val: '86' },
                { label: '2.00 (76%)', val: '76' },
                { label: '3.00 (50%)', val: '50' },
              ].map((preset) => (
                <button
                  key={preset.val}
                  type="button"
                  onClick={() => onTargetChange(preset.val)}
                  className={`min-h-[36px] px-3 rounded-full text-xs font-semibold tabular-nums border transition-colors duration-150 ${
                    targetPercent === preset.val
                      ? 'bg-[#5CD8B4] border-[#5CD8B4] text-[#07080A]'
                      : 'bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label="Target percentage slider"
                value={Math.min(100, Math.max(0, Number(targetPercent) || 0))}
                onChange={(e) => onTargetChange(e.target.value)}
                className="flex-1 accent-[#5CD8B4] cursor-pointer"
              />
              <div className="flex items-center gap-1">
                <input
                  id="target-percent-input"
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  aria-label="Target percentage"
                  value={targetPercent}
                  onChange={(e) => onTargetChange(e.target.value)}
                  className="w-20 min-h-[40px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-2.5 text-sm text-white text-right tabular-nums focus:outline-none focus:border-[#5CD8B4]"
                />
                <span className="text-xs text-[#A1A1AA]">%</span>
              </div>
            </div>
          </div>

          <div
            className={`rounded-2xl p-4 border flex items-center gap-4 ${
              targetPlan.status === 'achieved' ||
              targetPlan.status === 'achievable'
                ? 'bg-[#5CD8B4]/10 border-[#5CD8B4]/30'
                : targetPlan.status === 'impossible'
                  ? 'bg-[#F87171]/10 border-[#F87171]/30'
                  : 'bg-[#FBBF24]/10 border-[#FBBF24]/30'
            }`}
          >
            {targetPlan.requiredAverage !== null && (
              <RadialGauge
                percent={Math.min(100, Math.max(0, targetPlan.requiredAverage))}
                size={64}
                strokeWidth={6}
                tone={
                  targetPlan.status === 'impossible'
                    ? 'red'
                    : targetPlan.status === 'achieved' ||
                        targetPlan.status === 'achievable'
                      ? 'emerald'
                      : 'amber'
                }
                label={
                  <span className="text-xs">
                    {targetPlan.requiredAverage.toFixed(0)}%
                  </span>
                }
              />
            )}
            <div className="space-y-1 min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider text-white">
                {targetPlan.status === 'achieved'
                  ? 'Target reached'
                  : targetPlan.status === 'achievable'
                    ? `Need ${targetPlan.requiredAverage?.toFixed(2)}% on remaining`
                    : targetPlan.status === 'impossible'
                      ? 'Goal is out of reach'
                      : targetPlan.status === 'no_remaining'
                        ? 'No remaining assessments'
                        : 'Enter a target from 0% to 100%'}
              </div>
              <p className="text-xs text-[#E4E4E7] leading-relaxed">
                {targetPlan.message}
              </p>
              {targetPlan.weightsIncomplete && (
                <p className="text-[11px] text-[#FBBF24]">
                  Weights currently total {targetPlan.configuredWeight.toFixed(0)}% (not 100%).
                </p>
              )}
            </div>
          </div>
        </div>

        {/* What-If Future Scores */}
        <div className="gradi-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-white">
              Try future scores
            </h3>
            <button
              type="button"
              onClick={onResetWhatIf}
              className="min-h-[36px] px-3 rounded-full bg-[#1E1E24] hover:bg-[#27272F] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <div className="gradi-hero-glow rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <RadialGauge
                percent={whatIfResult.projectedWithPace ?? 0}
                size={64}
                strokeWidth={6}
                tone={whatIfResult.projectedWithPace !== null ? 'emerald' : 'muted'}
                label={
                  <span className="text-xs">
                    {whatIfResult.projectedWithPace !== null
                      ? `${whatIfResult.projectedWithPace.toFixed(0)}%`
                      : '—'}
                  </span>
                }
              />
              <div>
                <span className="text-xs font-medium text-[#5CD8B4]">
                  Projected Final
                </span>
                <div className="text-2xl font-bold text-white tabular-nums">
                  {whatIfResult.projectedWithPace !== null
                    ? `${whatIfResult.projectedWithPace.toFixed(2)}%`
                    : '—'}
                </div>
                <span className="text-[11px] text-[#A1A1AA] tabular-nums">
                  Floor: {whatIfResult.projectedMinimumFloor.toFixed(1)}%
                </span>
              </div>
            </div>
            {projectedConvertedGrade !== null && (
              <div className="text-right">
                <span className="text-[11px] text-[#A1A1AA] block">
                  Est. Grade
                </span>
                <span className="text-2xl font-bold text-[#5CD8B4] tabular-nums">
                  {projectedConvertedGrade.toFixed(2)}
                </span>
              </div>
            )}
          </div>

          {whatIfResult.uncompletedWeighted.length === 0 ? (
            <div className="rounded-xl bg-[#1E1E24] border border-[#26262C] p-4 text-xs text-[#A1A1AA]">
              All weighted assessments already have scores.
            </div>
          ) : (
            <div className="space-y-2.5">
              {whatIfResult.uncompletedWeighted.map(
                ({ assessment, effectiveWeight, categoryName }) => (
                  <div
                    key={assessment.id}
                    className="px-3.5 py-3 rounded-xl bg-[#1E1E24] border border-[#26262C] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {assessment.name}
                        </p>
                        <p className="text-[11px] text-[#71717A] tabular-nums">
                          {categoryName} · {effectiveWeight}% of subject grade
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          aria-label={`What-if score for ${assessment.name}`}
                          value={whatIfScores[assessment.id] ?? ''}
                          onChange={(e) =>
                            onWhatIfScoreChange(assessment.id, e.target.value)
                          }
                          placeholder={
                            standing.currentAverage !== null
                              ? standing.currentAverage.toFixed(0)
                              : '85'
                          }
                          className="w-16 min-h-[36px] rounded-lg bg-[#141418] border border-[#26262C] px-2 text-sm text-white text-right tabular-nums placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]"
                        />
                        <span className="text-xs text-[#A1A1AA]">%</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      aria-label={`Slide what-if score for ${assessment.name}`}
                      value={Number(
                        whatIfScores[assessment.id] ||
                          standing.currentAverage ||
                          85,
                      )}
                      onChange={(e) =>
                        onWhatIfScoreChange(assessment.id, e.target.value)
                      }
                      className="w-full accent-[#5CD8B4] cursor-pointer"
                    />
                  </div>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
