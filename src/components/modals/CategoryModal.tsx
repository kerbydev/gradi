import React, { useEffect, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { ASSESSMENT_CATEGORY_TYPES } from '@/services/constants';
import { validateCategoryInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type {
  AssessmentCategory,
  AssessmentCategoryType,
  WeightingMode,
} from '@/types/gradi';

export function CategoryModal({
  open,
  onClose,
  subjectId,
  weightingMode,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  subjectId: string;
  weightingMode: WeightingMode;
  editing?: AssessmentCategory | null;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [name, setName] = useState('');
  const [type, setType] = useState<AssessmentCategoryType>('quiz');
  const [weight, setWeight] = useState('20');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setName(editing.name);
      setType(editing.type);
      setWeight(String(editing.weight));
    } else {
      setName('');
      setType('quiz');
      setWeight(weightingMode === 'category' ? '20' : '0');
    }
  }, [open, editing, weightingMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const check = validateCategoryInput({
      name,
      weight: weightingMode === 'category' ? weight : 0,
      requireWeight: weightingMode === 'category',
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.updateCategory(session.user.id, editing.id, {
          name,
          type,
          weight: weightingMode === 'category' ? Number(weight) : 0,
        });
        showToast('success', 'Category updated');
      } else {
        await api.createCategory(session.user.id, {
          subject_id: subjectId,
          name,
          type,
          weight: weightingMode === 'category' ? Number(weight) : 0,
        });
        showToast('success', 'Category added');
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save category',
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
      title={editing ? 'Edit grade group' : 'Add grade group'}
      description="Group similar quizzes, assignments, labs, or exams together."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="cat-name"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
              Grade group name
          </label>
          <input
            id="cat-name"
            type="text"
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Quizzes, Laboratory, Major Exams"
            className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
          />
          {errors.name && (
            <p
              role="alert"
              aria-live="polite"
              className="text-xs text-[#F87171] mt-1.5"
            >
              {errors.name}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="cat-type"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Type
            </label>
            <select
              id="cat-type"
              value={type}
              onChange={(e) =>
                setType(e.target.value as AssessmentCategoryType)
              }
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            >
              {ASSESSMENT_CATEGORY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {weightingMode === 'category' && (
            <div>
              <label
                htmlFor="cat-weight"
                className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
              >
                Share of subject grade (%)
              </label>
              <input
                id="cat-weight"
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
              />
              {errors.weight && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="text-xs text-[#F87171] mt-1.5"
                >
                  {errors.weight}
                </p>
              )}
            </div>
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
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add grade group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
