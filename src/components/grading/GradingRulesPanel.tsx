import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import * as api from '@/api/gradiApi';
import { GradingRuleModal } from '@/components/modals/GradingRuleModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { analyzeGradingRules } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { GradingProfile, GradingRule } from '@/types/gradi';

export function GradingRulesPanel({
  gradingProfile,
  rules,
}: {
  gradingProfile: GradingProfile;
  rules: GradingRule[];
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<GradingRule | null>(null);
  const [deletingRule, setDeletingRule] = useState<GradingRule | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const sortedRules = useMemo(
    () => [...rules].sort((a, b) => b.min_percent - a.min_percent),
    [rules],
  );

  const coverage = useMemo(() => analyzeGradingRules(rules), [rules]);

  const handleDelete = async () => {
    if (!session?.user.id || !deletingRule) return;
    await api.deleteGradingRule(session.user.id, deletingRule.id);
    await refreshWorkspace();
    showToast('success', 'Grade range deleted');
  };

  const handleReset = async () => {
    if (!session?.user.id) return;
    await api.resetGradingRulesToDefault(session.user.id, gradingProfile.id);
    await refreshWorkspace();
    showToast('success', 'Restored MSU-IIT standard scale');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">
            {gradingProfile.name}
          </h3>
          <p className="text-xs text-[#A1A1AA] mt-0.5">
            Percentage ranges mapped to final grades from 1.00 to 5.00
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="min-h-[40px] px-3 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center gap-1.5 transition-colors duration-150"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset MSU-IIT scale</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRule(null);
              setModalOpen(true);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add grade range</span>
          </button>
        </div>
      </div>

      {/* Coverage & Overlap Check */}
      {coverage.isValid ? (
        <div className="rounded-xl bg-[#5CD8B4]/10 border border-[#5CD8B4]/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#5CD8B4]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            All percentages from 0% to 100% map cleanly with no overlaps or missing ranges.
          </span>
        </div>
      ) : (
        <div
          role="alert"
          className="rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/30 px-3.5 py-3 space-y-1.5 text-xs text-[#FBBF24]"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Your grading scale needs an update</span>
          </div>
          {coverage.overlaps.map((o) => (
            <p key={o} className="text-[#FDE68A] pl-6">
              Overlap: {o}
            </p>
          ))}
          {coverage.gaps.length > 0 && (
            <p className="text-[#FDE68A] pl-6">
              No grade is set for {coverage.gaps.join(', ')}. Add or adjust a grade range so every score from 0% to 100% has a grade.
            </p>
          )}
        </div>
      )}

      {/* Clean Rule List */}
      <div className="space-y-2">
        {sortedRules.map((rule) => (
          <div
            key={rule.id}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#1E1E24] border border-[#26262C]"
          >
            <div className="flex items-center gap-4 min-w-0">
              <span className="inline-flex items-center justify-center min-w-[54px] px-2.5 py-1 rounded-lg bg-[#5CD8B4]/12 border border-[#5CD8B4]/25 text-xs font-semibold text-[#5CD8B4] tabular-nums">
                {rule.grade.toFixed(2)}
              </span>
              <span className="text-sm text-white tabular-nums">
                {rule.min_percent.toFixed(2)}% – {rule.max_percent.toFixed(2)}%
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditingRule(rule);
                  setModalOpen(true);
                }}
        aria-label={`Edit grade range for ${rule.grade.toFixed(2)}`}
                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-white hover:bg-[#27272F] transition-colors duration-150"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDeletingRule(rule)}
        aria-label={`Delete grade range for ${rule.grade.toFixed(2)}`}
                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#A1A1AA] hover:text-[#F87171] hover:bg-[#27272F] transition-colors duration-150"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <GradingRuleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        gradingProfileId={gradingProfile.id}
        editing={editingRule}
      />

      <ConfirmDialog
        open={Boolean(deletingRule)}
        onClose={() => setDeletingRule(null)}
        onConfirm={handleDelete}
        title="Delete grade range?"
        description={
          deletingRule
            ? `Remove the ${deletingRule.min_percent.toFixed(2)}%–${deletingRule.max_percent.toFixed(2)}% range for grade ${deletingRule.grade.toFixed(2)}?`
            : ''
        }
        confirmLabel="Delete range"
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleReset}
        title="Restore MSU-IIT standard scale?"
        description="This replaces your current rules with the standard MSU-IIT 1.00–5.00 percentage scale."
        confirmLabel="Restore scale"
        danger={false}
      />
    </div>
  );
}
