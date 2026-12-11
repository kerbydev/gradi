import React, { useEffect, useMemo, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import {
  computeAssessmentPercentage,
  getAssessmentWeightForSave,
} from '@/services/calculations';
import { ASSESSMENT_CATEGORY_TYPES } from '@/services/constants';
import { validateAssessmentInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type {
  Assessment,
  AssessmentCategory,
  AssessmentCategoryType,
  InputMethod,
  Subject,
} from '@/types/gradi';

export function AssessmentModal({
  open,
  onClose,
  subject,
  categories,
  assessments,
  editing,
  defaultCategoryId,
}: {
  open: boolean;
  onClose: () => void;
  subject: Subject;
  categories: AssessmentCategory[];
  assessments: Assessment[];
  editing?: Assessment | null;
  defaultCategoryId?: string | null;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [categoryId, setCategoryId] = useState('');
  const [creatingNewCategory, setCreatingNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('Coursework');
  const [newCategoryType, setNewCategoryType] =
    useState<AssessmentCategoryType>('quiz');
  const [newCategoryWeight, setNewCategoryWeight] = useState('100');

  const [name, setName] = useState('');
  const [inputMethod, setInputMethod] = useState<InputMethod>('raw');
  const [score, setScore] = useState('');
  const [totalPoints, setTotalPoints] = useState('100');
  const [percentage, setPercentage] = useState('');
  const [weight, setWeight] = useState('10');
  const [customShare, setCustomShare] = useState(false);
  const [dueDate, setDueDate] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setCreatingNewCategory(false);
      setCategoryId(editing.category_id);
      setName(editing.name);
      setInputMethod(editing.input_method);
      setScore(editing.score !== null ? String(editing.score) : '');
      setTotalPoints(
        editing.total_points !== null ? String(editing.total_points) : '100',
      );
      setPercentage(
        editing.percentage !== null ? String(editing.percentage) : '',
      );
      setWeight(String(editing.weight));
      setCustomShare(subject.weighting_mode === 'category' && editing.weight > 0);
      setDueDate(editing.due_date ?? '');
      setIsCompleted(editing.is_completed);
    } else {
      const hasCats = categories.length > 0;
      setCreatingNewCategory(!hasCats);
      setCategoryId(
        defaultCategoryId && categories.some((c) => c.id === defaultCategoryId)
          ? defaultCategoryId
          : categories[0]?.id ?? '',
      );
      setNewCategoryName(
        subject.weighting_mode === 'category' ? 'Quizzes' : 'Coursework',
      );
      setNewCategoryType('quiz');
      setNewCategoryWeight(subject.weighting_mode === 'category' ? '20' : '0');
      setName('');
      setInputMethod('raw');
      setScore('');
      setTotalPoints('100');
      setPercentage('');
      setWeight(subject.weighting_mode === 'category' ? '50' : '10');
      setCustomShare(false);
      setDueDate('');
      setIsCompleted(false);
    }
  }, [open, editing, categories, defaultCategoryId, subject.weighting_mode]);

  const selectedCategory = categories.find((category) => category.id === categoryId);
  const categoryName = creatingNewCategory ? newCategoryName.trim() || 'this category' : selectedCategory?.name ?? 'this category';
  const categoryAssessmentCount = creatingNewCategory
    ? 1
    : assessments.filter((assessment) => assessment.category_id === categoryId).length +
      (editing?.category_id === categoryId ? 0 : 1);
  const categoryHasCustomShares = !creatingNewCategory && assessments.some(
    (assessment) =>
      assessment.category_id === categoryId &&
      assessment.id !== editing?.id &&
      assessment.weight > 0,
  );
  const customShareValue = getAssessmentWeightForSave(
    subject.weighting_mode,
    customShare,
    Number(weight),
  );

  const previewPercentage = useMemo(() => {
    if (inputMethod === 'raw') {
      if (score.trim() === '' || totalPoints.trim() === '') return null;
      return computeAssessmentPercentage({
        input_method: 'raw',
        score: Number(score),
        total_points: Number(totalPoints),
        percentage: null,
      });
    }
    if (percentage.trim() === '') return null;
    return computeAssessmentPercentage({
      input_method: 'percent',
      score: null,
      total_points: null,
      percentage: Number(percentage),
    });
  }, [inputMethod, score, totalPoints, percentage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const check = validateAssessmentInput({
      category_id: categoryId,
      name,
      input_method: inputMethod,
      score,
      total_points: totalPoints,
      percentage,
      weight:
        subject.weighting_mode === 'category' && !customShare ? '0' : weight,
      is_completed: isCompleted,
      creatingNewCategory,
      newCategoryName,
    });
    if (subject.weighting_mode === 'category' && categoryHasCustomShares && !customShare) {
      setErrors({ customShare: 'Set a custom share for this assessment to continue.' });
      return;
    }
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      let resolvedCategoryId = categoryId;
      if (creatingNewCategory) {
        const createdCat = await api.createCategory(session.user.id, {
          subject_id: subject.id,
          name: newCategoryName.trim(),
          type: newCategoryType,
          weight:
            subject.weighting_mode === 'category'
              ? Number(newCategoryWeight) || 0
              : 0,
        });
        resolvedCategoryId = createdCat.id;
      }

      const parsedScore =
        inputMethod === 'raw' && score.trim() !== '' ? Number(score) : null;
      const parsedTotal =
        inputMethod === 'raw' && totalPoints.trim() !== ''
          ? Number(totalPoints)
          : null;
      const parsedPct =
        inputMethod === 'percent' && percentage.trim() !== ''
          ? Number(percentage)
          : null;

      if (editing) {
        await api.updateAssessment(session.user.id, editing.id, {
          category_id: resolvedCategoryId,
          name,
          input_method: inputMethod,
          score: parsedScore,
          total_points: parsedTotal,
          percentage: parsedPct,
          weight: customShareValue,
          due_date: dueDate || null,
          is_completed: isCompleted,
        });
        showToast('success', 'Assessment updated');
      } else {
        await api.createAssessment(session.user.id, {
          subject_id: subject.id,
          category_id: resolvedCategoryId,
          name,
          input_method: inputMethod,
          score: parsedScore,
          total_points: parsedTotal,
          percentage: parsedPct,
          weight: customShareValue,
          due_date: dueDate || null,
          is_completed: isCompleted,
        });
        showToast('success', 'Assessment added');
      }

      await refreshWorkspace();
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save assessment',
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
      title={editing ? 'Edit assessment' : 'Add assessment'}
      description={`${subject.code} · ${subject.name}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Category Selection or Frictionless Inline Create */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ass-category"
              className="block text-sm font-medium text-[#A1A1AA]"
            >
              Grade group
            </label>
            {categories.length > 0 && !editing && (
              <button
                type="button"
                onClick={() => setCreatingNewCategory((prev) => !prev)}
                className="text-xs font-medium text-[#5CD8B4] hover:text-[#78E6C6]"
              >
                {creatingNewCategory
                  ? 'Choose existing group'
                  : '+ New group inline'}
              </button>
            )}
          </div>

          {creatingNewCategory ? (
            <div className="rounded-xl bg-[#1E1E24] border border-[#26262C] p-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-cat-name"
                    className="block text-xs text-[#A1A1AA] mb-1"
                  >
                    New group name
                  </label>
                  <input
                    id="new-cat-name"
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Quizzes"
                    className="w-full min-h-[42px] rounded-xl bg-[#141418] border border-[#26262C] px-3 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
                  />
                  {errors.newCategoryName && (
                    <p
                      role="alert"
                      aria-live="polite"
                      className="text-xs text-[#F87171] mt-1"
                    >
                      {errors.newCategoryName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="new-cat-type"
                    className="block text-xs text-[#A1A1AA] mb-1"
                  >
                    Type
                  </label>
                  <select
                    id="new-cat-type"
                    value={newCategoryType}
                    onChange={(e) =>
                      setNewCategoryType(
                        e.target.value as AssessmentCategoryType,
                      )
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#141418] border border-[#26262C] px-3 text-sm text-white focus:outline-none focus:border-[#5CD8B4]"
                  >
                    {ASSESSMENT_CATEGORY_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {subject.weighting_mode === 'category' && (
                <div>
                  <label
                    htmlFor="new-cat-weight"
                    className="block text-xs text-[#A1A1AA] mb-1"
                  >
                    Grade group share of subject grade (%)
                  </label>
                  <input
                    id="new-cat-weight"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={newCategoryWeight}
                    onChange={(e) => setNewCategoryWeight(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl bg-[#141418] border border-[#26262C] px-3 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]"
                  />
                </div>
              )}
            </div>
          ) : (
            <>
              <select
                id="ass-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {subject.weighting_mode === 'category'
                      ? ` (${cat.weight}%)`
                      : ''}
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="text-xs text-[#F87171] mt-1"
                >
                  {errors.category_id}
                </p>
              )}
            </>
          )}
        </div>

        {/* Assessment Name */}
        <div>
          <label
            htmlFor="ass-name"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            Assessment name
          </label>
          <input
            id="ass-name"
            type="text"
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Quiz 1, Midterm Exam, Lab 2"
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

        {/* Input Method Toggle */}
        <div>
          <span className="block text-sm font-medium text-[#A1A1AA] mb-1.5">
            Score format
          </span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#1E1E24] border border-[#26262C]">
            <button
              type="button"
              onClick={() => setInputMethod('raw')}
              className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors duration-150 ${
                inputMethod === 'raw'
                  ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Raw score (e.g., 45/50)
            </button>
            <button
              type="button"
              onClick={() => setInputMethod('percent')}
              className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors duration-150 ${
                inputMethod === 'percent'
                  ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              Direct percentage (%)
            </button>
          </div>
        </div>

        {inputMethod === 'raw' ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ass-score"
                className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
              >
                Your score
              </label>
              <input
                id="ass-score"
                type="number"
                step="any"
                min="0"
                value={score}
                onChange={(e) => {
                  setScore(e.target.value);
                  if (e.target.value.trim() !== '' && totalPoints.trim() !== '') {
                    setIsCompleted(true);
                  }
                }}
                placeholder="Leave blank if not yet taken"
                className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
              />
              {errors.score && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="text-xs text-[#F87171] mt-1.5"
                >
                  {errors.score}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="ass-total"
                className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
              >
                Total points
              </label>
              <input
                id="ass-total"
                type="number"
                step="any"
                min="0.01"
                value={totalPoints}
                onChange={(e) => setTotalPoints(e.target.value)}
                placeholder="100"
                className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
              />
              {errors.total_points && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="text-xs text-[#F87171] mt-1.5"
                >
                  {errors.total_points}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div>
            <label
              htmlFor="ass-percent"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Percentage (%)
            </label>
            <input
              id="ass-percent"
              type="number"
              step="any"
              min="0"
              max="100"
              value={percentage}
              onChange={(e) => {
                setPercentage(e.target.value);
                if (e.target.value.trim() !== '') {
                  setIsCompleted(true);
                }
              }}
              placeholder="0 – 100 (leave blank if upcoming)"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.percentage && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.percentage}
              </p>
            )}
          </div>
        )}

        {/* Live Computed Percentage Preview */}
        <div className="rounded-xl bg-[#5CD8B4]/10 border border-[#5CD8B4]/25 px-3.5 py-2.5 flex items-center justify-between">
          <span className="text-xs sm:text-sm text-[#A1A1AA]">
            Your score percentage
          </span>
          <span className="text-sm font-semibold text-[#5CD8B4] tabular-nums">
            {previewPercentage !== null
              ? `${previewPercentage.toFixed(2)}%`
              : '—'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {subject.weighting_mode === 'individual' ? (
            <div>
              <label htmlFor="ass-weight" className="block text-sm font-medium text-[#A1A1AA] mb-1.5">
                Share of subject grade (%)
              </label>
              <input id="ass-weight" type="number" step="0.5" min="0" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]" />
              {errors.weight && <p role="alert" aria-live="polite" className="text-xs text-[#F87171] mt-1.5">{errors.weight}</p>}
            </div>
          ) : (
            <div className="space-y-2">
              <details className="rounded-xl bg-[#1E1E24] border border-[#26262C] p-3" open={customShare}>
                <summary className="cursor-pointer text-sm font-medium text-[#A1A1AA]">Advanced options</summary>
                <div className="pt-3 space-y-3">
                  <label className="flex items-center gap-2 text-sm text-white">
                    <input type="checkbox" checked={customShare} onChange={(e) => setCustomShare(e.target.checked)} className="h-4 w-4 accent-[#5CD8B4]" />
                    Set a custom share
                  </label>
                  {customShare && (
                    <div>
                      <label htmlFor="ass-weight" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                        This assessment&apos;s share of the {categoryName} grade (%)
                      </label>
                      <input id="ass-weight" type="number" step="0.5" min="0" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} className="w-full min-h-[44px] rounded-xl bg-[#141418] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]" />
                      {errors.weight && <p role="alert" aria-live="polite" className="text-xs text-[#F87171] mt-1.5">{errors.weight}</p>}
                      <p className="text-xs text-[#71717A] mt-2">Use this if your syllabus says this assessment counts differently from other assessments in this category.</p>
                    </div>
                  )}
                </div>
              </details>
              {!customShare && categoryHasCustomShares && (
                <div className="px-1 space-y-1">
                  <p className="text-xs text-[#FBBF24]">This group already uses custom shares. Set this assessment’s share from your syllabus so it counts toward your grade.</p>
                  {errors.customShare && <p role="alert" className="text-xs text-[#F87171]">{errors.customShare}</p>}
                </div>
              )}
              {!customShare && !categoryHasCustomShares && categoryAssessmentCount > 0 && (
                <p className="text-xs text-[#71717A] px-1">
                  {categoryAssessmentCount === 1
                    ? `This is the only assessment in ${categoryName}, so it represents 100% of that category.`
                    : `These ${categoryAssessmentCount} assessments share ${categoryName} equally. Each represents ${(100 / categoryAssessmentCount).toFixed(2).replace(/\.00$/, '')}% of that category.`}{' '}
                  {selectedCategory
                    ? `The ${categoryName} category contributes ${selectedCategory.weight}% to your subject grade.`
                    : 'The grade group share contributes to your subject grade.'}
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="ass-due"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Due date <span className="text-[#71717A]">(optional)</span>
            </label>
            <input
              id="ass-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
          </div>
        </div>

        <div>
          <label className="flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E1E24] border border-[#26262C] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isCompleted}
              onChange={(e) => setIsCompleted(e.target.checked)}
              className="h-4 w-4 rounded accent-[#5CD8B4]"
            />
            <span className="text-sm font-medium text-white">
              Mark as completed
            </span>
          </label>
          {errors.is_completed && (
            <p
              role="alert"
              aria-live="polite"
              className="text-xs text-[#F87171] mt-1.5"
            >
              {errors.is_completed}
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
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save assessment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
