import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Edit2, Plus, Trash2 } from 'lucide-react';
import * as api from '@/api/gradiApi';
import { SemesterModal } from '@/components/modals/SemesterModal';
import { SubjectModal } from '@/components/modals/SubjectModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { RadialGauge } from '@/components/ui/VisualMeters';
import { computeSubjectStanding } from '@/services/calculations';
import { formatNumericGrade, formatUnits } from '@/services/constants';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import type { Subject } from '@/types/gradi';

export function SubjectsPage() {
  const { navigate } = useRouter();
  const {
    session,
    snapshot,
    selectedSemester,
    selectedSemesterSubjects,
    refreshWorkspace,
    showToast,
  } = useAppState();

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState<Subject | null>(null);

  const totalUnits = useMemo(
    () =>
      selectedSemesterSubjects.reduce((sum, s) => sum + Number(s.units), 0),
    [selectedSemesterSubjects],
  );

  const handleDelete = async () => {
    if (!session?.user.id || !deleting) return;
    await api.deleteSubject(session.user.id, deleting.id);
    await refreshWorkspace();
    showToast('success', 'Subject deleted', `${deleting.code} removed.`);
  };

  if (!selectedSemester) {
    return (
      <>
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Create a semester first"
          description="Every subject belongs to a semester. Create one for this term, then add your subjects."
          actionLabel="Create semester"
          onAction={() => setSemesterModalOpen(true)}
        />
        <SemesterModal
          open={semesterModalOpen}
          onClose={() => setSemesterModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#141418] border border-[#26262C] text-xs font-medium text-white tabular-nums">
            {selectedSemesterSubjects.length}{' '}
            {selectedSemesterSubjects.length === 1 ? 'subject' : 'subjects'} ·{' '}
            {formatUnits(totalUnits)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setSubjectModalOpen(true);
          }}
          className="min-h-[42px] px-4 rounded-full bg-gradient-to-r from-[#6AE2BF] to-[#44C29E] hover:from-[#7CEBD0] hover:to-[#56CFA9] text-[#060709] text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_18px_rgba(92,216,180,0.22)] active:scale-[0.98] transition-all duration-150"
        >
          <Plus className="h-4 w-4" />
          <span>Add subject</span>
        </button>
      </div>

      {selectedSemesterSubjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects yet"
          description="Add your subjects for this term to track scores and final grades."
          actionLabel="Add subject"
          onAction={() => {
            setEditing(null);
            setSubjectModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {selectedSemesterSubjects.map((subject) => {
            const cats = (snapshot?.categories ?? []).filter(
              (c) => c.subject_id === subject.id,
            );
            const items = (snapshot?.assessments ?? []).filter(
              (a) => a.subject_id === subject.id,
            );
            const standing = computeSubjectStanding(subject, cats, items);
            const pct = standing.currentAverage;

            return (
              <div
                key={subject.id}
                className="gradi-card p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#3A3A44] transition-colors duration-150"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#5CD8B4]/12 text-xs font-semibold text-[#5CD8B4]">
                        {subject.code}
                      </span>
                      <span className="text-xs text-[#A1A1AA] tabular-nums">
                        {formatUnits(subject.units)}
                      </span>
                      {!subject.counts_in_gwa && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#1E1E24] text-[#71717A]">
                          Excluded from GWA
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-semibold text-white line-clamp-2">
                      {subject.name}
                    </h3>
                  </div>

                  {subject.tracking_mode === 'assessments' ? (
                    <RadialGauge
                      percent={pct ?? 0}
                      size={56}
                      strokeWidth={5}
                      tone={pct !== null ? 'emerald' : 'muted'}
                      label={
                        <span className="text-xs">
                          {pct !== null ? `${pct.toFixed(0)}%` : '—'}
                        </span>
                      }
                    />
                  ) : (
                    <div className="h-[56px] min-w-[56px] px-3 rounded-2xl bg-[#1E1E24] border border-[#26262C] flex items-center justify-center text-base font-bold text-[#5CD8B4] tabular-nums">
                      {subject.final_status ??
                        (subject.final_grade !== null
                          ? formatNumericGrade(subject.final_grade)
                          : '—')}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#26262C]">
                  <div>
                    {subject.final_status ? (
                      <StatusBadge
                        variant="amber"
                        icon="none"
                        label={subject.final_status}
                      />
                    ) : subject.final_grade !== null ? (
                      <StatusBadge
                        variant="emerald"
                        icon="check"
                        label={formatNumericGrade(subject.final_grade)}
                        className="tabular-nums"
                      />
                    ) : (
                      <span className="text-xs text-[#71717A] tabular-nums">
                        {subject.tracking_mode === 'assessments'
                          ? `${standing.completedAssessments}/${standing.totalAssessments} done`
                          : 'No final grade'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(subject);
                        setSubjectModalOpen(true);
                      }}
                      aria-label={`Edit ${subject.code}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1E1E24] hover:bg-[#27272F] text-[#A1A1AA] hover:text-white flex items-center justify-center transition-colors duration-150"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(subject)}
                      aria-label={`Delete ${subject.code}`}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#1E1E24] hover:bg-[#F87171]/15 text-[#A1A1AA] hover:text-[#F87171] flex items-center justify-center transition-colors duration-150"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`#/subjects/${subject.id}`)}
                      className="min-h-[40px] px-3.5 rounded-full bg-[#5CD8B4] hover:bg-[#78E6C6] text-[#07080A] text-xs font-semibold inline-flex items-center gap-1 transition-colors duration-150"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SubjectModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
        editing={editing}
        semesterId={selectedSemester.id}
        onCreated={(subject) => navigate(`#/subjects/${subject.id}`)}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete subject?"
        description={
          deleting
            ? `Are you sure you want to delete ${deleting.code} (${deleting.name})? All its categories and recorded scores will also be deleted.`
            : ''
        }
        confirmLabel="Delete subject"
      />
    </div>
  );
}
