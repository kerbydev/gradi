import React, { useEffect, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { VALID_NUMERIC_GRADES } from '@/services/constants';
import { validateGradingRuleInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { GradingRule } from '@/types/gradi';

export function GradingRuleModal({
  open,
  onClose,
  gradingProfileId,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  gradingProfileId: string;
  editing?: GradingRule | null;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [minPercent, setMinPercent] = useState('96');
  const [maxPercent, setMaxPercent] = useState('100');
  const [grade, setGrade] = useState('1.00');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setMinPercent(String(editing.min_percent));
      setMaxPercent(String(editing.max_percent));
      setGrade(editing.grade.toFixed(2));
    } else {
      setMinPercent('90');
      setMaxPercent('95.99');
      setGrade('1.25');
    }
  }, [open, editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const check = validateGradingRuleInput({
      min_percent: minPercent,
      max_percent: maxPercent,
      grade,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.updateGradingRule(session.user.id, editing.id, {
          min_percent: Number(minPercent),
          max_percent: Number(maxPercent),
          grade: Number(grade),
        });
        showToast('success', 'Rule updated');
      } else {
        await api.createGradingRule(session.user.id, {
          grading_profile_id: gradingProfileId,
          min_percent: Number(minPercent),
          max_percent: Number(maxPercent),
          grade: Number(grade),
        });
        showToast('success', 'Rule added');
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save rule',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit grade range' : 'Add grade range'}
      description="Choose which score percentages receive this grade."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="rule-min"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Lowest score (%)
            </label>
            <input
              id="rule-min"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={minPercent}
              onChange={(e) => setMinPercent(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]"
            />
            {errors.min_percent && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.min_percent}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="rule-max"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Highest score (%)
            </label>
            <input
              id="rule-max"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={maxPercent}
              onChange={(e) => setMaxPercent(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]"
            />
            {errors.max_percent && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.max_percent}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="rule-grade"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            Converted grade
          </label>
          <select
            id="rule-grade"
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]"
          >
            {VALID_NUMERIC_GRADES.map((g) => (
              <option key={g} value={g.toFixed(2)}>
                {g.toFixed(2)}
              </option>
            ))}
          </select>
          {errors.grade && (
            <p
              role="alert"
              aria-live="polite"
              className="text-xs text-[#F87171] mt-1.5"
            >
              {errors.grade}
            </p>
          )}
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] text-sm font-medium text-white transition-colors duration-150"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-sm font-semibold transition-colors duration-150 disabled:opacity-50"
          >
            {saving ? 'Saving…' : editing ? 'Save range' : 'Add range'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
