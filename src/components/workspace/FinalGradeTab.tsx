import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { GradingRulesPanel } from '@/components/grading/GradingRulesPanel';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { GradePillSelector } from '@/components/ui/VisualMeters';
import {
  NON_NUMERIC_STATUSES,
  NON_NUMERIC_STATUS_LABELS,
  formatNumericGrade,
} from '@/services/constants';
import type {
  GradingProfile,
  GradingRule,
  NonNumericStatus,
  Subject,
  SubjectStanding,
} from '@/types/gradi';

export function FinalGradeTab({
  subject,
  standing,
  gradingProfile,
  rules,
  convertedCurrentGrade,
  finalMode,
  onFinalModeChange,
  manualGrade,
  onManualGradeChange,
  manualStatus,
  onManualStatusChange,
  savingFinal,
  onSubmitFinalGrade,
}: {
  subject: Subject;
  standing: SubjectStanding;
  gradingProfile: GradingProfile | null;
  rules: GradingRule[];
  convertedCurrentGrade: number | null;
  finalMode: 'convert' | 'numeric' | 'status';
  onFinalModeChange: (m: 'convert' | 'numeric' | 'status') => void;
  manualGrade: string;
  onManualGradeChange: (val: string) => void;
  manualStatus: NonNumericStatus;
  onManualStatusChange: (val: NonNumericStatus) => void;
  savingFinal: boolean;
  onSubmitFinalGrade: (e: React.FormEvent) => void;
}) {
  const [rulesExpanded, setRulesExpanded] = useState(false);

  return (
    <div className="space-y-6">
      <div className="gradi-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-medium uppercase tracking-wider text-[#A1A1AA]">
            Saved final grade
          </span>
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-white tabular-nums">
              {subject.final_status
                ? subject.final_status
                : subject.final_grade !== null
                  ? formatNumericGrade(subject.final_grade)
                  : 'Not set'}
            </span>
            {subject.final_grade_source && (
              <StatusBadge
                variant={
                  subject.final_grade_source === 'computed' ? 'emerald' : 'blue'
                }
                icon="info"
                label={
                  subject.final_grade_source === 'computed'
                    ? 'Calculated from scores'
                    : 'Entered manually'
                }
              />
            )}
          </div>
        </div>

        {standing.currentAverage !== null && (
          <div className="text-left sm:text-right">
            <span className="text-xs text-[#A1A1AA] block">
              Current assessment percentage
            </span>
            <span className="text-lg font-semibold text-[#5CD8B4] tabular-nums">
              {standing.currentAverage.toFixed(2)}%
            </span>
          </div>
        )}
      </div>

      <form onSubmit={onSubmitFinalGrade} className="gradi-card p-5 space-y-5">
        <h3 className="text-base font-semibold text-white">Save final grade</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => onFinalModeChange('convert')}
            className={`text-left p-3.5 rounded-xl border transition-colors duration-150 ${
              finalMode === 'convert'
                ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45'
                : 'bg-[#1E1E24] border-[#26262C] hover:bg-[#27272F]'
            }`}
          >
            <div className="text-sm font-semibold text-white">
              Use current average
            </div>
            <div className="text-xs text-[#A1A1AA] mt-1 tabular-nums">
              {standing.currentAverage !== null
                ? `${standing.currentAverage.toFixed(1)}% → ${
                    convertedCurrentGrade !== null
                      ? convertedCurrentGrade.toFixed(2)
                      : 'No rule match'
                  }`
                : 'Needs 1+ score'}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onFinalModeChange('numeric')}
            className={`text-left p-3.5 rounded-xl border transition-colors duration-150 ${
              finalMode === 'numeric'
                ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45'
                : 'bg-[#1E1E24] border-[#26262C] hover:bg-[#27272F]'
            }`}
          >
            <div className="text-sm font-semibold text-white">
              Pick a grade
            </div>
            <div className="text-xs text-[#A1A1AA] mt-1">
              Tap 1.00 – 5.00
            </div>
          </button>

          <button
            type="button"
            onClick={() => onFinalModeChange('status')}
            className={`text-left p-3.5 rounded-xl border transition-colors duration-150 ${
              finalMode === 'status'
                ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45'
                : 'bg-[#1E1E24] border-[#26262C] hover:bg-[#27272F]'
            }`}
          >
            <div className="text-sm font-semibold text-white">
              Enter a status
            </div>
            <div className="text-xs text-[#A1A1AA] mt-1">
              INC, IP, DR, WDRW
            </div>
          </button>
        </div>

        {finalMode === 'convert' && (
          <div className="rounded-xl bg-[#1E1E24] border border-[#26262C] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-white font-medium">
                {standing.currentAverage !== null
                  ? `Your current average is ${standing.currentAverage.toFixed(2)}%`
                  : 'No completed scores yet'}
              </p>
              <p className="text-xs text-[#A1A1AA] mt-0.5">
                Using {gradingProfile?.name ?? 'MSU-IIT Standard Scale'}
              </p>
            </div>
            <div className="text-2xl font-bold text-[#5CD8B4] tabular-nums">
              {convertedCurrentGrade !== null
                ? convertedCurrentGrade.toFixed(2)
                : '—'}
            </div>
          </div>
        )}

        {finalMode === 'numeric' && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#A1A1AA]">
              Select final grade
            </span>
            <GradePillSelector
              value={manualGrade}
              onChange={onManualGradeChange}
            />
            <p className="text-xs text-[#A1A1AA]">On the Philippine scale, 1.00 is the highest grade and 5.00 is the lowest.</p>
          </div>
        )}

        {finalMode === 'status' && (
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#A1A1AA]">
              Select a status (not included in GWA)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {NON_NUMERIC_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onManualStatusChange(st)}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors duration-150 ${
                    manualStatus === st
                      ? 'bg-[#FBBF24] border-[#FBBF24] text-[#07080A]'
                      : 'bg-[#1E1E24] border-[#26262C] text-white hover:bg-[#27272F]'
                  }`}
                  title={NON_NUMERIC_STATUS_LABELS[st]}
                >
                  {st}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#A1A1AA]">
              <span className="font-medium text-white">{NON_NUMERIC_STATUS_LABELS[manualStatus]}</span> · Status grades are not included in your GWA.
            </p>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={
              savingFinal ||
              (finalMode === 'convert' && convertedCurrentGrade === null)
            }
            className="min-h-[44px] px-5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {savingFinal ? 'Saving…' : 'Save final grade'}
          </button>
        </div>
      </form>

      {gradingProfile && (
        <div className="gradi-card overflow-hidden">
          <button
            type="button"
            onClick={() => setRulesExpanded((v) => !v)}
            className="w-full min-h-[56px] px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#1E1E24]/60 transition-colors duration-150"
          >
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">
                Grading scale
              </h3>
              <p className="text-xs text-[#A1A1AA]">
                {gradingProfile.name} · Set how percentages convert to grades
              </p>
            </div>
            {rulesExpanded ? (
              <ChevronUp className="h-5 w-5 text-[#A1A1AA]" />
            ) : (
              <ChevronDown className="h-5 w-5 text-[#A1A1AA]" />
            )}
          </button>

          {rulesExpanded && (
            <div className="px-5 pb-5 pt-3 border-t border-[#26262C]">
              <GradingRulesPanel
                gradingProfile={gradingProfile}
                rules={rules}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
