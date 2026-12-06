import React, { useEffect, useState } from 'react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { TERM_OPTIONS } from '@/services/constants';
import { validateSemesterInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { Semester, SemesterStatus, TermType } from '@/types/gradi';

export function SemesterModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing?: Semester | null;
}) {
  const { session, refreshWorkspace, showToast } = useAppState();
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [term, setTerm] = useState<TermType>('1st');
  const [startDate, setStartDate] = useState('2026-08-17');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<SemesterStatus>('active');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setAcademicYear(editing.academic_year);
      setTerm(editing.term);
      setStartDate(editing.start_date);
      setEndDate(editing.end_date ?? '');
      setStatus(editing.status);
    } else {
      const yr = new Date().getFullYear();
      setAcademicYear(`${yr}-${yr + 1}`);
      setTerm('1st');
      setStartDate(`${yr}-08-17`);
      setEndDate('');
      setStatus('active');
    }
  }, [open, editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    const check = validateSemesterInput({
      academic_year: academicYear,
      term,
      start_date: startDate,
      end_date: endDate || null,
      status,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.updateSemester(session.user.id, editing.id, {
          academic_year: academicYear,
          term,
          start_date: startDate,
          end_date: endDate || null,
          status,
        });
        showToast('success', 'Semester updated');
      } else {
        await api.createSemester(session.user.id, {
          academic_year: academicYear,
          term,
          start_date: startDate,
          end_date: endDate || null,
          status,
        });
        showToast('success', 'Semester created');
      }
      await refreshWorkspace();
      onClose();
    } catch (err) {
      showToast(
        'error',
        'Could not save semester',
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
      title={editing ? 'Edit semester' : 'Add semester'}
      description="Set up your school term dates. Only one semester can be active at a time."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="sem-ay"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Academic year
            </label>
            <input
              id="sem-ay"
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="2026-2027"
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] tabular-nums focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.academic_year && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.academic_year}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="sem-term"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Term
            </label>
            <select
              id="sem-term"
              value={term}
              onChange={(e) => setTerm(e.target.value as TermType)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            >
              {TERM_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="sem-start"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              Start date
            </label>
            <input
              id="sem-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.start_date && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.start_date}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="sem-end"
              className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
            >
              End date <span className="text-[#71717A]">(optional)</span>
            </label>
            <input
              id="sem-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
            />
            {errors.end_date && (
              <p
                role="alert"
                aria-live="polite"
                className="text-xs text-[#F87171] mt-1.5"
              >
                {errors.end_date}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="sem-status"
            className="block text-sm font-medium text-[#A1A1AA] mb-1.5"
          >
            Status
          </label>
          <select
            id="sem-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as SemesterStatus)}
            className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]"
          >
            <option value="active">Active (current semester)</option>
            <option value="archived">Archived (past or finished)</option>
          </select>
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
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create semester'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
