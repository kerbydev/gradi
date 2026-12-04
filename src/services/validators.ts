import {
  NON_NUMERIC_STATUSES,
  VALID_NUMERIC_GRADES,
  isValidNumericGrade,
} from '@/services/constants';
import type {
  GradingRule,
  InputMethod,
  NonNumericStatus,
  SemesterStatus,
  TermType,
  TrackingMode,
  WeightingMode,
} from '@/types/gradi';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateSemesterInput(input: {
  academic_year: string;
  term: TermType;
  start_date: string;
  end_date: string | null;
  status: SemesterStatus;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const ay = input.academic_year.trim();
  const ayMatch = /^(\d{4})-(\d{4})$/.exec(ay);
  if (!ayMatch) {
    errors.academic_year = 'Use the format YYYY-YYYY (for example, 2026-2027).';
  } else {
    const startYr = Number(ayMatch[1]);
    const endYr = Number(ayMatch[2]);
    if (endYr !== startYr + 1) {
      errors.academic_year =
        'The second year must be one year after the first (e.g., 2026-2027).';
    }
  }

  if (!['1st', '2nd', 'midyear'].includes(input.term)) {
    errors.term = 'Choose 1st, 2nd, or Midyear.';
  }

  if (!input.start_date) {
    errors.start_date = 'Please pick a start date.';
  }

  if (input.end_date && input.start_date && input.end_date < input.start_date) {
    errors.end_date = 'End date must be on or after the start date.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateSubjectInput(input: {
  code: string;
  name: string;
  units: number | string;
  instructor?: string | null;
  tracking_mode: TrackingMode;
  weighting_mode: WeightingMode;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const code = input.code.trim();
  const name = input.name.trim();
  const instructor = (input.instructor ?? '').trim();
  const units =
    typeof input.units === 'string' ? Number(input.units) : input.units;

  if (!code) {
    errors.code = 'Enter a subject code (like CSC 101).';
  } else if (code.length > 32) {
    errors.code = 'Subject code must be 32 characters or less.';
  }

  if (!name) {
    errors.name = 'Enter the subject name.';
  } else if (name.length > 120) {
    errors.name = 'Subject name must be 120 characters or less.';
  }

  if (Number.isNaN(units) || units < 0.01 || units > 12) {
    errors.units = 'Units must be between 0.01 and 12.';
  }

  if (instructor.length > 120) {
    errors.instructor = 'Instructor name must be 120 characters or less.';
  }

  if (!['assessments', 'manual'].includes(input.tracking_mode)) {
    errors.tracking_mode = 'Please choose how this subject is graded.';
  }

  if (!['individual', 'category'].includes(input.weighting_mode)) {
    errors.weighting_mode = 'Please choose how weights are structured.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCategoryInput(input: {
  name: string;
  weight: number | string;
  requireWeight?: boolean;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const weight =
    typeof input.weight === 'string' ? Number(input.weight) : input.weight;

  if (!name) {
    errors.name = 'Enter a group name (like Quizzes or Exams).';
  } else if (name.length > 80) {
    errors.name = 'Group name must be 80 characters or less.';
  }

  if (
    input.requireWeight !== false &&
    (Number.isNaN(weight) || weight < 0 || weight > 100)
  ) {
    errors.weight = 'Weight must be between 0% and 100%.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateAssessmentInput(input: {
  category_id: string;
  name: string;
  input_method: InputMethod;
  score: string | number | null;
  total_points: string | number | null;
  percentage: string | number | null;
  weight: string | number;
  is_completed: boolean;
  creatingNewCategory?: boolean;
  newCategoryName?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.name.trim();

  if (input.creatingNewCategory) {
    if (!(input.newCategoryName ?? '').trim()) {
      errors.newCategoryName = 'Enter a group name for this assessment.';
    }
  } else if (!input.category_id) {
    errors.category_id = 'Select a category or create a new one.';
  }

  if (!name) {
    errors.name = 'Enter an assessment name (like Quiz 1).';
  } else if (name.length > 160) {
    errors.name = 'Name must be 160 characters or less.';
  }

  const weight = Number(input.weight);
  if (input.weight === '' || Number.isNaN(weight) || weight < 0 || weight > 100) {
    errors.weight = 'Weight must be between 0% and 100%.';
  }

  const hasScore =
    input.score !== null &&
    input.score !== undefined &&
    String(input.score).trim() !== '';
  const hasTotal =
    input.total_points !== null &&
    input.total_points !== undefined &&
    String(input.total_points).trim() !== '';
  const hasPct =
    input.percentage !== null &&
    input.percentage !== undefined &&
    String(input.percentage).trim() !== '';

  if (input.input_method === 'raw') {
    if (hasScore || hasTotal || input.is_completed) {
      const score = Number(input.score);
      const total = Number(input.total_points);
      if (!hasTotal || Number.isNaN(total) || total <= 0) {
        errors.total_points = 'Total points must be greater than 0.';
      }
      if (!hasScore || Number.isNaN(score) || score < 0) {
        errors.score = 'Score must be 0 or higher.';
      } else if (!Number.isNaN(total) && total > 0 && score > total) {
        errors.score = 'Score cannot be greater than total points.';
      }
    }
    if (input.is_completed && (!hasScore || !hasTotal)) {
      errors.is_completed =
        'Enter both your score and total points before marking this completed.';
    }
  } else {
    if (hasPct || input.is_completed) {
      const pct = Number(input.percentage);
      if (!hasPct || Number.isNaN(pct) || pct < 0 || pct > 100) {
        errors.percentage = 'Percentage must be between 0% and 100%.';
      }
    }
    if (input.is_completed && !hasPct) {
      errors.is_completed =
        'Enter a percentage score before marking this completed.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFinalGradeValue(
  mode: 'numeric' | 'status',
  grade: number | null,
  status: NonNumericStatus | null,
): string | null {
  if (mode === 'numeric') {
    if (!isValidNumericGrade(grade)) {
      return `Pick a valid grade (${VALID_NUMERIC_GRADES.map((g) => g.toFixed(2)).join(', ')}).`;
    }
  } else {
    if (!status || !NON_NUMERIC_STATUSES.includes(status)) {
      return 'Choose INC, IP, DR, or WDRW.';
    }
  }
  return null;
}

export interface RuleCoverageAnalysis {
  isValid: boolean;
  overlaps: string[];
  gaps: string[];
}

export function analyzeGradingRules(rules: GradingRule[]): RuleCoverageAnalysis {
  if (rules.length === 0) {
    return {
      isValid: false,
      overlaps: [],
      gaps: ['0.00% – 100.00%'],
    };
  }

  const sorted = [...rules].sort((a, b) => a.min_percent - b.min_percent);
  const overlaps: string[] = [];
  const gaps: string[] = [];

  if (sorted[0].min_percent > 0.01) {
    gaps.push(`0.00% – ${(sorted[0].min_percent - 0.01).toFixed(2)}%`);
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];
    if (current.max_percent >= next.min_percent) {
      overlaps.push(
        `${current.min_percent.toFixed(2)}%–${current.max_percent.toFixed(2)}% overlaps with ${next.min_percent.toFixed(2)}%–${next.max_percent.toFixed(2)}%`,
      );
    } else if (next.min_percent - current.max_percent > 0.015) {
      gaps.push(
        `${(current.max_percent + 0.01).toFixed(2)}% – ${(next.min_percent - 0.01).toFixed(2)}%`,
      );
    }
  }

  const last = sorted[sorted.length - 1];
  if (last.max_percent < 99.99) {
    gaps.push(`${(last.max_percent + 0.01).toFixed(2)}% – 100.00%`);
  }

  return {
    isValid: overlaps.length === 0 && gaps.length === 0,
    overlaps,
    gaps,
  };
}

export function validateGradingRuleInput(input: {
  min_percent: string | number;
  max_percent: string | number;
  grade: string | number;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const min = Number(input.min_percent);
  const max = Number(input.max_percent);
  const grade = Number(input.grade);

  if (
    input.min_percent === '' ||
    Number.isNaN(min) ||
    min < 0 ||
    min > 100
  ) {
    errors.min_percent = 'Minimum % must be between 0 and 100.';
  }

  if (
    input.max_percent === '' ||
    Number.isNaN(max) ||
    max < 0 ||
    max > 100
  ) {
    errors.max_percent = 'Maximum % must be between 0 and 100.';
  } else if (!Number.isNaN(min) && max < min) {
    errors.max_percent =
      'Maximum % must be greater than or equal to Minimum %.';
  }

  if (!isValidNumericGrade(grade)) {
    errors.grade = 'Choose a valid Philippine grade (1.00 to 5.00).';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
