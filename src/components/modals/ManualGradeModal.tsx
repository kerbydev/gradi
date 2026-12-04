import React, { useEffect, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { GradePillSelector } from '@/components/ui/VisualMeters';
import {
  NON_NUMERIC_STATUSES,
  NON_NUMERIC_STATUS_LABELS,
} from '@/services/constants';
import { validateFinalGradeValue } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { NonNumericStatus, Subject } from '@/types/gradi';

export function ManualGradeModal({
  open,
  onClose,
  subject,
}: {
  open: boolean;
  onClose: () => void;
  subject: Subject | null;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [mode, setMode] = useState<'numeric' | 'status'>('numeric');
  const [grade, setGrade] = useState<string>('1.50');
  const [status, setStatus] = useState<NonNumericStatus>('INC');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !subject) return;
    setError(null);
    if (subject.final_status) {
      setMode('status');
      setStatus(subject.final_status);
      setGrade('1.50');
    } else {
      setMode('numeric');
      setGrade(
        subject.final_grade !== null ? subject.final_grade.toFixed(2) : '1.50',
      );
      setStatus('INC');
    }
  }, [open, subject]);

  if (!subject) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const numericGrade = mode === 'numeric' ? Number(grade) : null;
    const statusVal = mode === 'status' ? status : null;
    const errMsg = validateFinalGradeValue(mode, numericGrade, statusVal);
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setSaving(true);
    try {
      await api.saveSubjectFinalGrade(session.user.id, subject.id, {
        final_grade: numericGrade,
        final_status: statusVal,
        final_grade_source: 'manual',
      });
      await refreshWorkspace();
      showToast('success', 'Final grade saved', `${subject.code} updated.`);
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save grade',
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
      title="Set final grade"
      description={`${subject.code} · ${subject.name}`}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#1E1E24] border border-[#26262C]">
          <button
            type="button"
            onClick={() => {
              setMode('numeric');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors duration-150 ${
              mode === 'numeric'
                ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Numeric grade
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('status');
              setError(null);
            }}
            className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-medium transition-colors duration-150 ${
              mode === 'status'
                ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Non-numeric status
          </button>
        </div>

        {mode === 'numeric' ? (
          <div>
            <span className="block text-xs font-medium text-[#A1A1AA] mb-2">
              Pick grade (1.00 – 5.00)
            </span>
            <GradePillSelector value={grade} onChange={setGrade} />
          </div>
        ) : (
          <div>
            <span className="block text-xs font-medium text-[#A1A1AA] mb-2">
              Pick status (excluded from GWA)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {NON_NUMERIC_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  title={NON_NUMERIC_STATUS_LABELS[st]}
                  className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors duration-150 ${
                    status === st
                      ? 'bg-[#FBBF24] border-[#FBBF24] text-[#07080A]'
                      : 'bg-[#1E1E24] border-[#26262C] text-white hover:bg-[#27272F]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            aria-live="polite"
            className="text-xs text-[#F87171]"
          >
            {error}
          </p>
        )}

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
            {saving ? 'Saving…' : 'Save final grade'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
