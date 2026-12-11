import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Edit2,
  Plus,
  Target,
} from 'lucide-react';
import * as api from '@/api/gradiApi';
import { AssessmentModal } from '@/components/modals/AssessmentModal';
import { CategoryModal } from '@/components/modals/CategoryModal';
import { SubjectModal } from '@/components/modals/SubjectModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { FinalGradeTab } from '@/components/workspace/FinalGradeTab';
import { PredictorTab } from '@/components/workspace/PredictorTab';
import { ScoresTab } from '@/components/workspace/ScoresTab';
import {
  computeSubjectStanding,
  computeTargetPlan,
  computeWhatIfProjection,
  mapPercentageToGrade,
} from '@/services/calculations';
import { formatNumericGrade, isValidUuid } from '@/services/constants';
import { validateFinalGradeValue } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import { useRouter } from '@/state/RouterContext';
import type {
  Assessment,
  AssessmentCategory,
  NonNumericStatus,
  Subject,
} from '@/types/gradi';

export type WorkspaceTab = 'scores' | 'predictor' | 'final';

export function SubjectWorkspaceContent({
  subject,
  initialTab = 'scores',
  hideBreadcrumb = false,
}: {
  subject: Subject;
  initialTab?: WorkspaceTab;
  hideBreadcrumb?: boolean;
}) {
  const { navigate } = useRouter();
  const { session, snapshot, refreshWorkspace, showToast } = useAppState();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [editSubjectOpen, setEditSubjectOpen] = useState(false);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<AssessmentCategory | null>(null);
  const [deletingCategory, setDeletingCategory] =
    useState<AssessmentCategory | null>(null);

  const [assModalOpen, setAssModalOpen] = useState(false);
  const [editingAssessment, setEditingAssessment] = useState<Assessment | null>(
    null,
  );
  const [defaultCatForAss, setDefaultCatForAss] = useState<string | null>(null);
  const [deletingAssessment, setDeletingAssessment] =
    useState<Assessment | null>(null);

  const [targetPercent, setTargetPercent] = useState('90');
  const [whatIfScores, setWhatIfScores] = useState<Record<string, string>>({});

  const [finalMode, setFinalMode] = useState<'convert' | 'numeric' | 'status'>(
    subject.tracking_mode === 'assessments' ? 'convert' : 'numeric',
  );
  const [manualGrade, setManualGrade] = useState<string>(
    subject.final_grade !== null ? subject.final_grade.toFixed(2) : '1.50',
  );
  const [manualStatus, setManualStatus] = useState<NonNumericStatus>(
    subject.final_status ?? 'INC',
  );
  const [savingFinal, setSavingFinal] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, subject.id]);

  useEffect(() => {
    setWhatIfScores({});
    setFinalMode(
      subject.final_status
        ? 'status'
        : subject.tracking_mode === 'assessments' &&
            subject.final_grade_source !== 'manual'
          ? 'convert'
          : 'numeric',
    );
    setManualGrade(
      subject.final_grade !== null ? subject.final_grade.toFixed(2) : '1.50',
    );
    setManualStatus(subject.final_status ?? 'INC');
  }, [
    subject.id,
    subject.tracking_mode,
    subject.final_grade,
    subject.final_status,
    subject.final_grade_source,
  ]);

  const categories = useMemo(
    () =>
      (snapshot?.categories ?? [])
        .filter((c) => c.subject_id === subject.id)
        .sort((a, b) => a.sort_order - b.sort_order),
    [snapshot?.categories, subject.id],
  );

  const assessments = useMemo(
    () =>
      (snapshot?.assessments ?? []).filter((a) => a.subject_id === subject.id),
    [snapshot?.assessments, subject.id],
  );

  const standing = useMemo(
    () => computeSubjectStanding(subject, categories, assessments),
    [subject, categories, assessments],
  );

  const gradingProfile = useMemo(() => {
    if (!snapshot) return null;
    return (
      snapshot.gradingProfiles.find(
        (gp) => gp.id === subject.grading_profile_id,
      ) ??
      snapshot.gradingProfiles.find(
        (gp) => gp.id === snapshot.profile.default_grading_profile_id,
      ) ??
      snapshot.gradingProfiles[0] ??
      null
    );
  }, [snapshot, subject.grading_profile_id]);

  const rules = useMemo(() => {
    if (!snapshot || !gradingProfile) return [];
    return snapshot.gradingRules.filter(
      (r) => r.grading_profile_id === gradingProfile.id,
    );
  }, [snapshot, gradingProfile]);

  const convertedCurrentGrade = useMemo(
    () => mapPercentageToGrade(standing.currentAverage, rules),
    [standing.currentAverage, rules],
  );

  const targetPlan = useMemo(
    () => computeTargetPlan(standing, targetPercent),
    [standing, targetPercent],
  );

  const whatIfResult = useMemo(
    () =>
      computeWhatIfProjection(
        subject,
        categories,
        assessments,
        standing,
        whatIfScores,
      ),
    [subject, categories, assessments, standing, whatIfScores],
  );

  const projectedConvertedGrade = useMemo(
    () => mapPercentageToGrade(whatIfResult.projectedWithPace, rules),
    [whatIfResult.projectedWithPace, rules],
  );

  const handleTabKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    const tabs: WorkspaceTab[] = ['scores', 'predictor', 'final'];
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(tabs[(currentIndex + 1) % tabs.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(tabs[(currentIndex - 1 + tabs.length) % tabs.length]);
    }
  };

  const handleDeleteCategory = async () => {
    if (!session?.user.id || !deletingCategory) return;
    await api.deleteCategory(session.user.id, deletingCategory.id);
    await refreshWorkspace();
    showToast('success', 'Category deleted');
  };

  const handleDeleteAssessment = async () => {
    if (!session?.user.id || !deletingAssessment) return;
    await api.deleteAssessment(session.user.id, deletingAssessment.id);
    await refreshWorkspace();
    showToast('success', 'Assessment deleted');
  };

  const handleSaveFinalGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    let gradeToSave: number | null = null;
    let statusToSave: NonNumericStatus | null = null;
    let source: 'computed' | 'manual' = 'manual';

    if (finalMode === 'convert') {
      if (convertedCurrentGrade === null) {
        showToast(
          'error',
          'No percentage to convert',
          'Record at least one completed score or choose manual entry.',
        );
        return;
      }
      gradeToSave = convertedCurrentGrade;
      source = 'computed';
    } else if (finalMode === 'numeric') {
      const num = Number(manualGrade);
      const err = validateFinalGradeValue('numeric', num, null);
      if (err) {
        showToast('error', 'Invalid grade', err);
        return;
      }
      gradeToSave = num;
      source = 'manual';
    } else {
      const err = validateFinalGradeValue('status', null, manualStatus);
      if (err) {
        showToast('error', 'Invalid status', err);
        return;
      }
      statusToSave = manualStatus;
      source = 'manual';
    }

    setSavingFinal(true);
    try {
      await api.saveSubjectFinalGrade(session.user.id, subject.id, {
        final_grade: gradeToSave,
        final_status: statusToSave,
        final_grade_source: source,
        percent_basis:
          source === 'computed' ? standing.currentAverage : null,
      });
      await refreshWorkspace();
      showToast('success', 'Final grade saved', `${subject.code} updated.`);
    } catch (err) {
      showToast(
        'error',
        'Could not save grade',
        err instanceof Error ? err.message : undefined,
      );
    } finally {
      setSavingFinal(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {!hideBreadcrumb && (
          <a
            href="#/subjects"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/subjects');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A1A1AA] hover:text-white transition-colors duration-150"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Subjects</span>
          </a>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#5CD8B4]/12 border border-[#5CD8B4]/30 text-xs font-semibold text-[#5CD8B4]">
                {subject.code}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[#1E1E24] border border-[#26262C] text-[#A1A1AA] tabular-nums">
                {subject.units} {subject.units === 1 ? 'unit' : 'units'}
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[#1E1E24] border border-[#26262C] text-[#A1A1AA]">
                {subject.tracking_mode === 'assessments'
                  ? subject.weighting_mode === 'category'
                    ? 'Grade group weights'
                    : 'Individual weights'
                  : 'Manual final grade'}
              </span>
              {subject.final_status ? (
                <StatusBadge
                  variant="amber"
                  icon="none"
                  label={`Final: ${subject.final_status}`}
                />
              ) : subject.final_grade !== null ? (
                <StatusBadge
                  variant="emerald"
                  icon="check"
                  label={`Final: ${formatNumericGrade(subject.final_grade)}`}
                  className="tabular-nums"
                />
              ) : null}
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-white">
              {subject.name}
            </h2>
            {subject.instructor && (
              <p className="text-sm text-[#A1A1AA]">{subject.instructor}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditSubjectOpen(true)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] border border-[#26262C] text-sm font-medium text-white inline-flex items-center gap-2 transition-colors duration-150"
            >
              <Edit2 className="h-4 w-4 text-[#A1A1AA]" />
              <span>Edit subject</span>
            </button>

            {subject.tracking_mode === 'assessments' && (
              <button
                type="button"
                onClick={() => {
                  setEditingAssessment(null);
                  setDefaultCatForAss(categories[0]?.id ?? null);
                  setAssModalOpen(true);
                }}
                className="min-h-[42px] px-4 rounded-full bg-gradient-to-r from-[#6AE2BF] to-[#44C29E] hover:from-[#7CEBD0] hover:to-[#56CFA9] text-[#060709] text-sm font-semibold inline-flex items-center gap-1.5 shadow-[0_4px_18px_rgba(92,216,180,0.22)] active:scale-[0.98] transition-all duration-150"
              >
                <Plus className="h-4 w-4" />
                <span>Add assessment</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3 Clear Tabs */}
      <div
        role="tablist"
        aria-label="Subject workspace sections"
        className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[#141418] border border-[#26262C]"
      >
        {[
          {
            id: 'scores' as WorkspaceTab,
            label: 'Scores',
            icon: <Calculator className="h-4 w-4" />,
          },
          {
            id: 'predictor' as WorkspaceTab,
            label: 'Grade goal',
            icon: <Target className="h-4 w-4" />,
          },
          {
            id: 'final' as WorkspaceTab,
            label: 'Final Grade',
            icon: <CheckCircle2 className="h-4 w-4" />,
          },
        ].map((tab, idx) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`flex-1 min-w-[160px] min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CD8B4] ${
                selected
                  ? 'bg-[#5CD8B4] text-[#07080A] font-semibold'
                  : 'text-[#A1A1AA] hover:text-white hover:bg-[#1E1E24]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'scores' && (
        <div role="tabpanel">
          <ScoresTab
            subject={subject}
            categories={categories}
            assessments={assessments}
            standing={standing}
            onGoToFinalTab={() => setActiveTab('final')}
            onEditSubject={() => setEditSubjectOpen(true)}
            onAddCategory={() => {
              setEditingCategory(null);
              setCatModalOpen(true);
            }}
            onEditCategory={(cat) => {
              setEditingCategory(cat);
              setCatModalOpen(true);
            }}
            onDeleteCategory={(cat) => setDeletingCategory(cat)}
            onAddAssessment={(catId) => {
              setEditingAssessment(null);
              setDefaultCatForAss(catId);
              setAssModalOpen(true);
            }}
            onEditAssessment={(item) => {
              setEditingAssessment(item);
              setAssModalOpen(true);
            }}
            onDeleteAssessment={(item) => setDeletingAssessment(item)}
          />
        </div>
      )}

      {activeTab === 'predictor' && (
        <div role="tabpanel">
          <PredictorTab
            standing={standing}
            targetPercent={targetPercent}
            onTargetChange={setTargetPercent}
            targetPlan={targetPlan}
            whatIfScores={whatIfScores}
            onWhatIfScoreChange={(id, val) =>
              setWhatIfScores((prev) => ({ ...prev, [id]: val }))
            }
            onResetWhatIf={() => setWhatIfScores({})}
            whatIfResult={whatIfResult}
            projectedConvertedGrade={projectedConvertedGrade}
          />
        </div>
      )}

      {activeTab === 'final' && (
        <div role="tabpanel">
          <FinalGradeTab
            subject={subject}
            standing={standing}
            gradingProfile={gradingProfile}
            rules={rules}
            convertedCurrentGrade={convertedCurrentGrade}
            finalMode={finalMode}
            onFinalModeChange={setFinalMode}
            manualGrade={manualGrade}
            onManualGradeChange={setManualGrade}
            manualStatus={manualStatus}
            onManualStatusChange={setManualStatus}
            savingFinal={savingFinal}
            onSubmitFinalGrade={handleSaveFinalGrade}
          />
        </div>
      )}

      <SubjectModal
        open={editSubjectOpen}
        onClose={() => setEditSubjectOpen(false)}
        editing={subject}
        semesterId={subject.semester_id}
      />

      <CategoryModal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        subjectId={subject.id}
        weightingMode={subject.weighting_mode}
        editing={editingCategory}
      />

      <AssessmentModal
        open={assModalOpen}
        onClose={() => setAssModalOpen(false)}
        subject={subject}
        categories={categories}
        assessments={assessments}
        editing={editingAssessment}
        defaultCategoryId={defaultCatForAss}
      />

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        onConfirm={handleDeleteCategory}
        title="Delete grade group?"
        description={
          deletingCategory
            ? `Deleting "${deletingCategory.name}" will also remove all assessments inside it.`
            : ''
        }
        confirmLabel="Delete grade group"
      />

      <ConfirmDialog
        open={Boolean(deletingAssessment)}
        onClose={() => setDeletingAssessment(null)}
        onConfirm={handleDeleteAssessment}
        title="Delete assessment?"
        description={
          deletingAssessment
            ? `Remove "${deletingAssessment.name}" from ${subject.code}?`
            : ''
        }
        confirmLabel="Delete assessment"
      />
    </div>
  );
}

export function SubjectWorkspacePage({ subjectId }: { subjectId: string }) {
  const { navigate } = useRouter();
  const { snapshot, workspaceLoading } = useAppState();

  if (workspaceLoading || !snapshot) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-2xl bg-[#1E1E24] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[#1E1E24] animate-pulse" />
      </div>
    );
  }

  const subject = isValidUuid(subjectId)
    ? snapshot.subjects.find((s) => s.id === subjectId)
    : undefined;

  if (!subject) {
    return (
      <EmptyState
        icon={<AlertCircle className="h-6 w-6" />}
        title="Subject not found"
        description="That link doesn’t match any subject in your account. It may have been removed or the URL is incomplete."
        actionLabel="Back to Subjects"
        onAction={() => navigate('#/subjects')}
      />
    );
  }

  return <SubjectWorkspaceContent subject={subject} />;
}
