import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react';
import * as api from '@/api/gradiApi';
import { Modal } from '@/components/ui/Modal';
import { validateSubjectInput } from '@/services/validators';
import { useAppState } from '@/state/AppStateContext';
import type { AssessmentCategoryType, Subject, TrackingMode, WeightingMode } from '@/types/gradi';

type GradeGroupDraft = { id: number; name: string; weight: string };

const commonGroups = (): GradeGroupDraft[] => [
  { id: 1, name: 'Quizzes', weight: '20' },
  { id: 2, name: 'Labs', weight: '30' },
  { id: 3, name: 'Exams', weight: '50' },
];

function categoryTypeForName(name: string): AssessmentCategoryType {
  const value = name.toLowerCase();
  if (value.includes('quiz')) return 'quiz';
  if (value.includes('exam') || value.includes('test')) return 'exam';
  if (value.includes('lab')) return 'laboratory';
  if (value.includes('project')) return 'project';
  if (value.includes('assignment') || value.includes('homework')) return 'assignment';
  if (value.includes('recitation')) return 'recitation';
  return 'other';
}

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
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [groups, setGroups] = useState<GradeGroupDraft[]>(commonGroups);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setStep(1);
    if (editing) {
      setShowMoreOptions(true);
      setCode(editing.code);
      setName(editing.name);
      setUnits(String(editing.units));
      setInstructor(editing.instructor ?? '');
      setTrackingMode(editing.tracking_mode);
      setWeightingMode(editing.weighting_mode);
      setCountsInGwa(editing.counts_in_gwa);
    } else {
      setShowMoreOptions(false);
      setCode('');
      setName('');
      setUnits('3');
      setInstructor('');
      setTrackingMode('assessments');
      setWeightingMode('category');
      setCountsInGwa(true);
      setGroups(commonGroups());
    }
  }, [open, editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user.id) return;

    if (!editing && step === 1 && trackingMode === 'assessments' && weightingMode === 'category') {
      const basicsCheck = validateSubjectInput({ code, name, units, instructor, tracking_mode: trackingMode, weighting_mode: weightingMode });
      if (!basicsCheck.valid) {
        setErrors(basicsCheck.errors);
        return;
      }
      setErrors({});
      setStep(2);
      return;
    }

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

    const validGroups = groups.filter((group) => group.name.trim());
    const groupWeightTotal = validGroups.reduce((total, group) => total + (Number(group.weight) || 0), 0);
    if (!editing && step === 2 && validGroups.length > 0 && Math.abs(groupWeightTotal - 100) > 0.001) {
      setErrors({ groups: `The group percentages total ${groupWeightTotal}%. Adjust them to 100%, or remove all groups and add them later.` });
      return;
    }

    setSaving(true);
    let subjectWasCreated = false;
    let createdSubject: Subject | null = null;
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
        subjectWasCreated = true;
        createdSubject = created;
        if (step === 2) {
          await Promise.all(validGroups.map((group) => api.createCategory(session.user.id, {
            subject_id: created.id,
            name: group.name.trim(),
            type: categoryTypeForName(group.name),
            weight: Number(group.weight) || 0,
          })));
        }
        showToast('success', 'Subject added', `${created.code} added to term.`);
      }
      await refreshWorkspace();
      if (createdSubject) onCreated?.(createdSubject);
      onClose();
    } catch (err) {
      if (subjectWasCreated) {
        await refreshWorkspace();
        if (createdSubject) onCreated?.(createdSubject);
        showToast('error', 'Subject added; group setup needs attention', err instanceof Error ? err.message : 'Open the subject and add any missing groups.');
        onClose();
      } else {
        showToast(
          'error',
          'Could not save subject',
          err instanceof Error ? err.message : undefined,
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit subject' : 'Add subject'}
      description={editing ? 'Update your subject details.' : step === 1 ? 'Add the basics now. You can change them later.' : `${code.trim()} · Set up grade groups from your syllabus.`}
      maxWidthClass="max-w-2xl"
    >
      {!editing && (
        <div className="flex items-center gap-2 mb-5" aria-label={`Step ${step} of 2`}>
          {[['1', 'Add subject'], ['2', 'Set up grading']].map(([number, label], index) => {
            const active = step === index + 1;
            const complete = step > index + 1;
            return <div key={number} className={`flex-1 rounded-xl border px-3 py-2 text-center text-sm font-medium ${active ? 'border-[#5CD8B4]/50 bg-[#5CD8B4]/10 text-[#5CD8B4]' : complete ? 'border-[#5CD8B4]/30 text-white' : 'border-[#26262C] text-[#71717A]'}`}>
              {complete ? <Check className="inline h-4 w-4 mr-1" /> : `${number}. `}{label}
            </div>;
          })}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {step === 1 && <>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px] gap-3">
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

          <div>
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
          <span className="block text-sm font-medium text-[#A1A1AA] mb-2">
            How do you want to track this subject?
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
              <div className="text-sm font-semibold text-white">Track scores</div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Add quizzes, labs, and exams as you get them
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
              <div className="text-sm font-semibold text-white">Enter final grade</div>
              <div className="text-xs text-[#A1A1AA] mt-0.5">
                Just enter my final grade
              </div>
            </button>
          </div>
        </div>

        {trackingMode === 'assessments' && (
          <div>
            <span className="block text-sm font-medium text-[#A1A1AA] mb-2">
              How does your syllabus calculate the grade?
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
              <div className="text-sm font-semibold text-white">By grade groups</div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Set how much Quizzes, Labs, and Exams each contribute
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
                  By assessment
                </div>
                <div className="text-xs text-[#A1A1AA] mt-0.5">
                  Set each quiz, lab, or exam&apos;s share individually
                </div>
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[#26262C] bg-[#111217]/60 overflow-hidden">
          <button
            type="button"
            aria-expanded={showMoreOptions}
            onClick={() => setShowMoreOptions((shown) => !shown)}
            className="w-full min-h-[48px] px-3.5 flex items-center justify-between gap-3 text-left text-sm text-[#D4D4D8] hover:bg-white/[0.03]"
          >
                  <span>More details <span className="text-[#71717A]">· instructor and GWA</span></span>
            <ChevronDown className={`h-4 w-4 text-[#5CD8B4] transition-transform ${showMoreOptions ? 'rotate-180' : ''}`} />
          </button>
          {showMoreOptions && (
            <div className="space-y-3 border-t border-[#26262C] p-3.5">
              <div>
                <label htmlFor="subj-instructor" className="block text-sm font-medium text-[#A1A1AA] mb-1.5">
                  Instructor <span className="text-[#71717A]">(optional)</span>
                </label>
                <input id="subj-instructor" type="text" maxLength={120} value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="Instructor name" className="w-full min-h-[44px] rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4] focus:ring-1 focus:ring-[#5CD8B4]" />
                {errors.instructor && <p role="alert" className="text-xs text-[#F87171] mt-1.5">{errors.instructor}</p>}
              </div>
              <label className="flex items-center gap-3 min-h-[44px] cursor-pointer select-none">
                <input type="checkbox" checked={countsInGwa} onChange={(e) => setCountsInGwa(e.target.checked)} className="h-4 w-4 rounded accent-[#5CD8B4]" />
                <span className="text-sm text-white font-medium">Include this subject in your GWA</span>
              </label>
              <p className="pl-7 text-xs text-[#71717A]">Turn this off if your school does not include this subject in your grade average.</p>
            </div>
          )}
        </div>

        </>}

        {step === 2 && (
          <section className="space-y-4" aria-labelledby="grade-groups-title">
            <div>
              <h3 id="grade-groups-title" className="text-base font-semibold text-white">How is {name.trim() || 'this subject'} graded?</h3>
              <p className="mt-1 text-sm text-[#A1A1AA]">Use your syllabus percentages. The presets are examples, so check them before saving.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setGroups(commonGroups())} className="min-h-[40px] rounded-full border border-[#3A3A44] px-3.5 text-sm text-white hover:border-[#5CD8B4]">Quizzes, Labs, Exams</button>
              <button type="button" onClick={() => setGroups([{ id: 4, name: 'Quizzes', weight: '40' }, { id: 5, name: 'Exams', weight: '60' }])} className="min-h-[40px] rounded-full border border-[#3A3A44] px-3.5 text-sm text-white hover:border-[#5CD8B4]">Quizzes and Exams</button>
              <button type="button" onClick={() => setGroups([])} className="min-h-[40px] rounded-full border border-[#3A3A44] px-3.5 text-sm text-white hover:border-[#5CD8B4]">I’ll add groups later</button>
            </div>
            <div className="space-y-2.5">
              {groups.length > 0 && <div className="grid grid-cols-[minmax(0,1fr)_100px_40px] gap-2 px-1 text-[10px] font-semibold uppercase tracking-wide text-[#71717A]"><span>Grade group</span><span className="text-center">Subject share</span><span /></div>}
              {groups.map((group) => (
                <div key={group.id} className="grid grid-cols-[minmax(0,1fr)_100px_40px] gap-2 items-center">
                  <input aria-label="Grade group name" value={group.name} maxLength={80} onChange={(event) => setGroups((current) => current.map((item) => item.id === group.id ? { ...item, name: event.target.value } : item))} placeholder="Group name" className="min-h-[44px] min-w-0 rounded-xl bg-[#1E1E24] border border-[#26262C] px-3.5 text-sm text-white placeholder-[#71717A] focus:outline-none focus:border-[#5CD8B4]" />
                  <div className="relative"><input aria-label={`${group.name || 'Group'} share of subject grade percent`} type="number" min="0" max="100" step="0.5" value={group.weight} onChange={(event) => setGroups((current) => current.map((item) => item.id === group.id ? { ...item, weight: event.target.value } : item))} className="min-h-[44px] w-full rounded-xl bg-[#1E1E24] border border-[#26262C] pl-3 pr-7 text-sm text-white tabular-nums focus:outline-none focus:border-[#5CD8B4]" /><span className="absolute right-3 top-3 text-sm text-[#A1A1AA]">%</span></div>
                  <button type="button" onClick={() => setGroups((current) => current.filter((item) => item.id !== group.id))} aria-label={`Remove ${group.name || 'group'}`} className="h-10 w-10 rounded-lg text-[#A1A1AA] hover:bg-[#F87171]/10 hover:text-[#F87171]"><Trash2 className="mx-auto h-4 w-4" /></button>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setGroups((current) => [...current, { id: Date.now(), name: '', weight: '0' }])} className="min-h-[42px] inline-flex items-center gap-2 rounded-xl border border-[#3A3A44] px-3.5 text-sm font-medium text-white hover:border-[#5CD8B4]"><Plus className="h-4 w-4" />Add a group</button>
            {(() => {
              const sum = groups.filter((group) => group.name.trim()).reduce((total, group) => total + (Number(group.weight) || 0), 0);
              return <p className={`text-sm ${sum === 100 ? 'text-[#5CD8B4]' : 'text-[#A1A1AA]'}`} aria-live="polite">{groups.length === 0 ? 'You can add groups later.' : `Group weights add up to ${sum}%${sum === 100 ? ' ✓' : ''}`}</p>;
            })()}
            {errors.groups && <p role="alert" className="text-sm text-[#F87171]">{errors.groups}</p>}
          </section>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          {step === 2 && !editing && <button type="button" onClick={() => { setErrors({}); setStep(1); }} className="min-h-[44px] px-4 rounded-xl bg-[#1E1E24] hover:bg-[#27272F] text-sm font-medium text-white">Back</button>}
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
            {saving ? 'Saving…' : editing ? 'Save changes' : step === 1 && trackingMode === 'assessments' && weightingMode === 'category' ? 'Continue' : step === 2 ? 'Add subject' : 'Add subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
