import { describe, expect, it } from 'vitest';
import {
  calculateGwaSummary,
  computeAssessmentPercentage,
  computeSubjectStanding,
  computeTargetPlan,
  computeWhatIfProjection,
  getAssessmentWeightForSave,
  getEqualAssessmentShares,
  getEffectiveAssessmentWeights,
  mapPercentageToGrade,
} from '@/services/calculations';
import { DEFAULT_MSUIIT_RULES } from '@/services/constants';
import type {
  Assessment,
  AssessmentCategory,
  GradingRule,
  Subject,
} from '@/types/gradi';

function makeSubject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 'subj-1',
    user_id: 'user-1',
    semester_id: 'sem-1',
    code: 'CSC 101',
    name: 'Intro to Computing',
    units: 3,
    instructor: null,
    tracking_mode: 'assessments',
    weighting_mode: 'individual',
    counts_in_gwa: true,
    grading_profile_id: null,
    final_grade: null,
    final_status: null,
    final_grade_source: null,
    created_at: '2026-08-01T00:00:00Z',
    updated_at: '2026-08-01T00:00:00Z',
    ...overrides,
  };
}

function makeAssessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    id: 'ass-1',
    user_id: 'user-1',
    subject_id: 'subj-1',
    category_id: 'cat-1',
    name: 'Quiz 1',
    input_method: 'raw',
    score: null,
    total_points: null,
    percentage: null,
    weight: 10,
    due_date: null,
    is_completed: false,
    completed_at: null,
    created_at: '2026-08-01T00:00:00Z',
    updated_at: '2026-08-01T00:00:00Z',
    ...overrides,
  };
}

function makeCategory(
  overrides: Partial<AssessmentCategory> = {},
): AssessmentCategory {
  return {
    id: 'cat-1',
    user_id: 'user-1',
    subject_id: 'subj-1',
    name: 'Quizzes',
    type: 'quiz',
    weight: 20,
    sort_order: 1,
    created_at: '2026-08-01T00:00:00Z',
    updated_at: '2026-08-01T00:00:00Z',
    ...overrides,
  };
}

describe('computeAssessmentPercentage', () => {
  it('computes raw and direct percentage inputs', () => {
    expect(
      computeAssessmentPercentage({
        input_method: 'raw',
        score: 18,
        total_points: 20,
        percentage: null,
      }),
    ).toBe(90);
    expect(
      computeAssessmentPercentage({
        input_method: 'percent',
        score: null,
        total_points: null,
        percentage: 82.5,
      }),
    ).toBe(82.5);
  });

  it('returns null for invalid inputs', () => {
    expect(
      computeAssessmentPercentage({
        input_method: 'raw',
        score: 21,
        total_points: 20,
        percentage: null,
      }),
    ).toBeNull();
    expect(
      computeAssessmentPercentage({
        input_method: 'percent',
        score: null,
        total_points: null,
        percentage: 101,
      }),
    ).toBeNull();
  });
});

describe('computeSubjectStanding & predictor', () => {
  it('automatically splits an all-default category equally and recalculates as items change', () => {
    const subject = makeSubject({ weighting_mode: 'category' });
    const category = makeCategory({ weight: 50 });
    const one = [makeAssessment({ id: 'one', weight: 0 })];
    expect(getEffectiveAssessmentWeights(subject, [category], one).get('one')).toBe(50);

    const two = [...one, makeAssessment({ id: 'two', weight: 0 })];
    const twoWeights = getEffectiveAssessmentWeights(subject, [category], two);
    expect(twoWeights.get('one')).toBe(25);
    expect(twoWeights.get('two')).toBe(25);

    const three = [...two, makeAssessment({ id: 'three', weight: 0 })];
    const threeWeights = getEffectiveAssessmentWeights(subject, [category], three);
    expect(threeWeights.get('one')).toBeCloseTo(50 / 3);
    expect(threeWeights.get('two')).toBeCloseTo(50 / 3);
    expect(threeWeights.get('three')).toBeCloseTo(50 / 3);

    const afterRemoval = getEffectiveAssessmentWeights(subject, [category], two);
    expect(afterRemoval.get('one')).toBe(25);
    expect(afterRemoval.get('three')).toBeUndefined();
  });

  it('rounds displayed equal shares so their total never exceeds 100%', () => {
    for (const count of [1, 2, 3, 6, 7]) {
      const shares = getEqualAssessmentShares(count);
      expect(shares.reduce((sum, share) => sum + Math.round(share * 100), 0)).toBe(10_000);
    }
    expect(getEqualAssessmentShares(3)).toEqual([33.34, 33.33, 33.33]);
  });

  it('keeps explicit custom shares on edit and applies them to the category weight', () => {
    const subject = makeSubject({ weighting_mode: 'category' });
    const category = makeCategory({ weight: 50 });
    const existingCustom = makeAssessment({ id: 'custom', weight: 35 });
    const savedWeight = getAssessmentWeightForSave('category', existingCustom.weight > 0, existingCustom.weight);
    expect(savedWeight).toBe(35);
    expect(getEffectiveAssessmentWeights(subject, [category], [existingCustom]).get('custom')).toBe(17.5);

    expect(getAssessmentWeightForSave('category', false, 35)).toBe(0);
    expect(getAssessmentWeightForSave('category', true, 40)).toBe(40);
  });

  it('leaves individual assessment weights unchanged', () => {
    expect(getAssessmentWeightForSave('individual', false, 27)).toBe(27);
    const subject = makeSubject({ weighting_mode: 'individual' });
    const assessment = makeAssessment({ id: 'individual', weight: 27 });
    expect(getEffectiveAssessmentWeights(subject, [], [assessment]).get('individual')).toBe(27);
  });

  it('matches individual weighting reference vector', () => {
    const subject = makeSubject({ weighting_mode: 'individual' });
    const assessments: Assessment[] = [
      makeAssessment({
        id: '1',
        name: 'Q1',
        score: 90,
        total_points: 100,
        weight: 10,
        is_completed: true,
      }),
      makeAssessment({
        id: '2',
        name: 'Q2',
        score: 85,
        total_points: 100,
        weight: 10,
        is_completed: true,
      }),
      makeAssessment({
        id: '3',
        name: 'Lab',
        score: 95,
        total_points: 100,
        weight: 20,
        is_completed: true,
      }),
      makeAssessment({
        id: '4',
        name: 'Midterm',
        score: 80,
        total_points: 100,
        weight: 20,
        is_completed: true,
      }),
      makeAssessment({
        id: '5',
        name: 'Final',
        weight: 40,
        is_completed: false,
      }),
    ];

    const standing = computeSubjectStanding(subject, [], assessments);
    expect(standing.earnedContribution).toBe(52.5);
    expect(standing.currentAverage).toBe(87.5);
    expect(standing.completedWeight).toBe(60);
    expect(standing.remainingWeight).toBe(40);
    expect(standing.configuredWeight).toBe(100);
    expect(standing.isWeightTotalValid).toBe(true);

    const plan = computeTargetPlan(standing, 90);
    expect(plan.status).toBe('achievable');
    expect(plan.requiredAverage).toBe(93.75);

    const projection = computeWhatIfProjection(
      subject,
      [],
      assessments,
      standing,
      { '5': '100' },
    );
    expect(projection.projectedWithPace).toBe(92.5);
  });

  it('matches category weighting reference vector and equal-weight fallback', () => {
    const subject = makeSubject({ weighting_mode: 'category' });
    const categories = [makeCategory({ id: 'cat-1', weight: 20 })];
    const assessments = [
      makeAssessment({
        id: 'q1',
        category_id: 'cat-1',
        score: 80,
        total_points: 100,
        weight: 40,
        is_completed: true,
      }),
      makeAssessment({
        id: 'q2',
        category_id: 'cat-1',
        score: 90,
        total_points: 100,
        weight: 60,
        is_completed: false,
      }),
    ];

    const standing = computeSubjectStanding(subject, categories, assessments);
    expect(standing.earnedContribution).toBe(6.4);
    expect(standing.completedWeight).toBe(8);
    expect(standing.remainingWeight).toBe(12);

    const equalAssessments = [
      makeAssessment({
        id: 'e1',
        category_id: 'cat-1',
        score: 80,
        total_points: 100,
        weight: 0,
        is_completed: true,
      }),
      makeAssessment({
        id: 'e2',
        category_id: 'cat-1',
        score: 100,
        total_points: 100,
        weight: 0,
        is_completed: true,
      }),
    ];
    const equalStanding = computeSubjectStanding(
      subject,
      categories,
      equalAssessments,
    );
    expect(equalStanding.currentAverage).toBe(90);
    expect(equalStanding.completedWeight).toBe(20);
  });
});

describe('calculateGwaSummary & grading conversion', () => {
  it('excludes INC/IP/DR/WDRW and computes unit-weighted GWA', () => {
    const subjects = [
      makeSubject({ id: 'a', code: 'A', units: 3, final_grade: 1.25 }),
      makeSubject({ id: 'b', code: 'B', units: 3, final_grade: 1.5 }),
      makeSubject({ id: 'c', code: 'C', units: 2, final_grade: 2.0 }),
      makeSubject({ id: 'inc', code: 'INC', units: 3, final_status: 'INC' }),
    ];

    const summary = calculateGwaSummary(subjects);
    expect(summary.gwa).toBeCloseTo(1.53125);
    expect(summary.countedUnits).toBe(8);
    expect(summary.uncountedUnits).toBe(3);
    expect(summary.excludedItems).toHaveLength(1);
    expect(summary.excludedItems[0].exclusionReason).toBe('Final status: INC');
  });

  it('maps percentages to MSU-IIT numeric grades', () => {
    const rules: GradingRule[] = DEFAULT_MSUIIT_RULES.map((r, i) => ({
      ...r,
      id: `r-${i}`,
      user_id: 'user-1',
      grading_profile_id: 'gp-1',
      created_at: '',
      updated_at: '',
    }));

    expect(mapPercentageToGrade(96, rules)).toBe(1.0);
    expect(mapPercentageToGrade(87.5, rules)).toBe(1.5);
    expect(mapPercentageToGrade(35, rules)).toBe(5.0);
  });
});
