import React, { useEffect, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { validateSubjectInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { Subject, TrackingMode, WeightingMode } from '@/types/gradi';

export function SubjectModal({
  open,
  onClose,
  editing,
  semesterId,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  editing?: Subject | null;
  semesterId: string;
  onCreated?: (subject: Subject) => void;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [units, setUnits] = useState('3');
  const [instructor, setInstructor] = useState('');
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('assessments');
  const [weightingMode, setWeightingMode] =
    useState<WeightingMode>('category');
  const [countsInGwa, setCountsInGwa] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setCode(editing.code);
      setName(editing.name);
      setUnits(String(editing.units));
      setInstructor(editing.instructor ?? '');
      setTrackingMode(editing.tracking_mode);
      setWeightingMode(editing.weighting_mode);
      setCountsInGwa(editing.counts_in_gwa);
    } else {
      setCode('');
      setName('');
      setUnits('3');
      setInstructor('');
      setTrackingMode('assessments');
      setWeightingMode('category');
      setCountsInGwa(true);
    }
  }, [open, editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const check = validateSubjectInput({
      code,
      name,
      units,
      instructor,
      tracking_mode: trackingMode,
      weighting_mode: weightingMode,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.updateSubject(session.user.id, editing.id, {
          code,
          name,
          units: Number(units),
          instructor: instructor || null,
          tracking_mode: trackingMode,
          weighting_mode: weightingMode,
          counts_in_gwa: countsInGwa,
        });
        showToast('success', 'Subject updated', `${code.trim()} saved.`);
      } else {
        const created = await api.createSubject(session.user.id, {
          semester_id: semesterId,
          code,
          name,
          units: Number(units),
          instructor: instructor || null,
          tracking_mode: trackingMode,
          weighting_mode: weightingMode,
          counts_in_gwa: countsInGwa,
        });
        showToast('success', 'Subject added', `${created.code} added to term.`);
        onCreated?.(created);
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save subject',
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
      title={editing ? 'Edit subject' : 'Add subject'}
      description="Enter your class details and choose how grades are tracked."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="subj-code"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Subject code
            </label>
            <input
              id="subj-code"
              type="text"
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CSC 101"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.code && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.code}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="subj-units"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Units
            </label>
            <input
              id="subj-units"
              type="number"
              step="0.5"
              min="0.01"
              max="12"
              value={units}
              onChange={(e) => setUnits(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.units && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.units}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="subj-name"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            Subject name
          </label>
          <input
            id="subj-name"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Data Structures & Algorithms"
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

        <div>
          <label
            htmlFor="subj-instructor"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            Instructor <span className="text-[#71717A]">(optional)</span>
          </label>
          <input
            id="subj-instructor"
            type="text"
            maxLength={120}
            value={instructor}
            onChange={(e) => setInstructor(e.target.value)}
            placeholder="Prof. Elena Navarro"
            className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
          />
          {errors.instructor && (
            <p
              role="alert"
              aria-live="polite"
              className="text-xs text-[#F87171] mt-1.5"
            >
              {errors.instructor}
            </p>
          )}
        </div>

        <div>
          <span className="block text-sm font-medium text-[#A1A1AA] mb-2">
            How is this subject graded?
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTrackingMode('assessments')}
              className={`min-h-[54px] text-left p-3 rounded-xl border transition-colors duration-150 ${
                trackingMode === 'assessments'
                  ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45 text-white'
                  : 'bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:bg-[#27272F]'
              }`}
            >
              <div className="text-sm font-semibold text-white">Assessments</div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Track quizzes, labs, and exams
              </div>
            </button>

            <button
              type="button"
              onClick={() => setTrackingMode('manual')}
              className={`min-h-[54px] text-left p-3 rounded-xl border transition-colors duration-150 ${
                trackingMode === 'manual'
                  ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45 text-white'
                  : 'bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:bg-[#27272F]'
              }`}
            >
              <div className="text-sm font-semibold text-white">Manual</div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Just enter my final grade
              </div>
            </button>
          </div>
        </div>

        {trackingMode === 'assessments' && (
          <div>
            <span className="block text-sm font-medium text-[#A1A1AA] mb-2">
              How are weights set?
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setWeightingMode('category')}
                className={`min-h-[54px] text-left p-3 rounded-xl border transition-colors duration-150 ${
                  weightingMode === 'category'
                    ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45 text-white'
                    : 'bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:bg-[#27272F]'
                }`}
              >
                <div className="text-sm font-semibold text-white">Category</div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Grouped by category, like Quizzes 20% + Exams 50%
                </div>
              </button>

              <button
                type="button"
                onClick={() => setWeightingMode('individual')}
                className={`min-h-[54px] text-left p-3 rounded-xl border transition-colors duration-150 ${
                  weightingMode === 'individual'
                    ? 'bg-[#5CD8B4]/12 border-[#5CD8B4]/45 text-white'
                    : 'bg-[#1E1E24] border-[#26262C] text-[#A1A1AA] hover:bg-[#27272F]'
                }`}
              >
                <div className="text-sm font-semibold text-white">
                  Individual
                </div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Each item has its own % of the final grade
                </div>
              </button>
            </div>
          </div>
        )}

        <label className="flex items-center gap-3 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E1E24] border border-[#26262C] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={countsInGwa}
            onChange={(e) => setCountsInGwa(e.target.checked)}
            className="h-4 w-4 rounded accent-[#5CD8B4]"
          />
          <span className="text-sm text-white font-medium">
            Count this subject in GWA
          </span>
        </label>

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
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
