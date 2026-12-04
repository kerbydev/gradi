import { describe, expect, it } from 'vitest';
import {
  analyzeGradingRules,
  validateAssessmentInput,
  validateSemesterInput,
  validateSubjectInput,
} from '@/services/validators';
import { DEFAULT_MSUIIT_RULES } from '@/services/constants';
import type { GradingRule } from '@/types/gradi';

describe('validators', () => {
  it('validates consecutive academic years and dates', () => {
    expect(
      validateSemesterInput({
        academic_year: '2026-2027',
        term: '1st',
        start_date: '2026-08-01',
        end_date: '2026-12-20',
        status: 'active',
      }).valid,
    ).toBe(true);

    expect(
      validateSemesterInput({
        academic_year: '2026-2028',
        term: '1st',
        start_date: '2026-08-01',
        end_date: null,
        status: 'active',
      }).valid,
    ).toBe(false);
  });

  it('validates subject units and required fields', () => {
    expect(
      validateSubjectInput({
        code: 'CSC 101',
        name: 'Computing',
        units: 3,
        tracking_mode: 'assessments',
        weighting_mode: 'individual',
      }).valid,
    ).toBe(true);

    expect(
      validateSubjectInput({
        code: 'CSC 101',
        name: 'Computing',
        units: 0,
        tracking_mode: 'assessments',
        weighting_mode: 'individual',
      }).valid,
    ).toBe(false);
  });

  it('prevents marking raw assessments completed without valid scores', () => {
    expect(
      validateAssessmentInput({
        category_id: 'cat-1',
        name: 'Quiz 1',
        input_method: 'raw',
        score: 101,
        total_points: 100,
        percentage: null,
        weight: 10,
        is_completed: true,
      }).valid,
    ).toBe(false);

    expect(
      validateAssessmentInput({
        category_id: 'cat-1',
        name: 'Final',
        input_method: 'raw',
        score: null,
        total_points: null,
        percentage: null,
        weight: 40,
        is_completed: false,
      }).valid,
    ).toBe(true);
  });

  it('verifies full 0-100 coverage for default MSU-IIT grading rules', () => {
    const rules: GradingRule[] = DEFAULT_MSUIIT_RULES.map((r, i) => ({
      ...r,
      id: `r-${i}`,
      user_id: 'u-1',
      grading_profile_id: 'gp-1',
      created_at: '',
      updated_at: '',
    }));
    const analysis = analyzeGradingRules(rules);
    expect(analysis.isValid).toBe(true);
    expect(analysis.overlaps).toEqual([]);
    expect(analysis.gaps).toEqual([]);
  });
});
