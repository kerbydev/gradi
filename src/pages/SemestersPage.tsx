import React, { useState } from 'react';
import { Archive, CalendarRange, CheckCircle2, Edit2, Plus, Trash2 } from 'lucide-react';
import * as api from '@/api/gradiApi';
import { SemesterModal } from '@/components/modals/SemesterModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { TERM_OPTIONS } from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import type { Semester } from '@/types/gradi';

export function SemestersPage() {
  const { session, snapshot, refreshWorkspace, showToast } = useAppState();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Semester | null>(null);
  const [deleting, setDeleting] = useState<Semester | null>(null);

  const semesters = snapshot?.semesters ?? [];

  const handleToggleActive = async (semester: Semester) => {
    if (!session?.user.id) return;
    if (semester.status === 'active') {
      await api.updateSemester(session.user.id, semester.id, {
        status: 'archived',
      });
      showToast('info', 'Semester moved to past semesters');
    } else {
      await api.setActiveSemester(session.user.id, semester.id, true);
      showToast('success', 'Active semester updated');
    }
    await refreshWorkspace();
  };

  const handleDelete = async () => {
    if (!session?.user.id || !deleting) return;
    await api.deleteSemester(session.user.id, deleting.id);
    await refreshWorkspace();
    showToast('success', 'Semester deleted');
  };

  const subjectCountFor = (semesterId: string) =>
    (snapshot?.subjects ?? []).filter((s) => s.semester_id === semesterId).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="px-3 py-1 rounded-full bg-[#141418] border border-[#26262C] text-xs font-medium text-[#A1A1AA] tabular-nums">
          {semesters.length} {semesters.length === 1 ? 'semester' : 'semesters'}
        </span>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="min-h-[42px] px-4 rounded-full bg-gradient-to-r from-[#6AE2BF] to-[#44C29E] hover:from-[#7CEBD0] hover:to-[#56CFA9] text-[#060709] text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_18px_rgba(92,216,180,0.22)] active:scale-[0.98] transition-all duration-150"
        >
          <Plus className="h-4 w-4" />
          <span>Add semester</span>
        </button>
      </div>

      {semesters.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="h-6 w-6" />}
          title="No semesters yet"
          description="Create your current semester first. Then add your subjects and start recording scores."
          actionLabel="Add semester"
          onAction={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {semesters.map((semester) => {
            const termLabel =
              TERM_OPTIONS.find((t) => t.value === semester.term)?.label ??
              semester.term;
            const subjectCount = subjectCountFor(semester.id);

            return (
              <div
                key={semester.id}
                className={`gradi-card p-5 flex flex-col justify-between gap-4 ${
                  semester.status === 'active'
                    ? 'border-[#5CD8B4]/35'
                    : 'border-[#26262C]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-white tabular-nums">
                        {semester.academic_year} · {termLabel}
                      </h3>
                      {semester.status === 'active' ? (
                        <StatusBadge
                          variant="emerald"
                          icon="check"
                          label="Current"
                        />
                      ) : (
                        <StatusBadge
                          variant="muted"
                          icon="archive"
                          label="Past"
                        />
                      )}
                    </div>
                    <p className="text-xs text-[#A1A1AA] mt-1.5 tabular-nums">
                      {semester.start_date} –{' '}
                      {semester.end_date || 'Ongoing'} · {subjectCount}{' '}
                      {subjectCount === 1 ? 'subject' : 'subjects'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#26262C]">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(semester)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-xs font-medium text-white inline-flex items-center gap-1.5 transition-colors duration-150"
                  >
                    {semester.status === 'active' ? (
                      <>
                        <Archive className="h-3.5 w-3.5 text-[#A1A1AA]" />
                        <span>Mark as past</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#5CD8B4]" />
                        <span>Make current</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(semester);
                        setModalOpen(true);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] text-xs font-medium text-[#A1A1AA] hover:text-white inline-flex items-center gap-1.5 transition-colors duration-150"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(semester)}
                      className="min-h-[40px] px-3 rounded-xl bg-[#1E1E24] hover:bg-[#F87171]/15 text-xs font-medium text-[#A1A1AA] hover:text-[#F87171] inline-flex items-center gap-1.5 transition-colors duration-150"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SemesterModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete semester?"
        description={
          deleting
            ? `Deleting ${deleting.academic_year} (${deleting.term}) will permanently remove ${subjectCountFor(deleting.id)} subject(s) and all their assessments.`
            : ''
        }
        confirmLabel="Delete semester"
      />
    </div>
  );
}
