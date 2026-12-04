import type {
  AssessmentCategoryType,
  GwaDecimals,
  NonNumericStatus,
  TermType,
} from '@/types/gradi';

export const VALID_NUMERIC_GRADES = [
  1.0,
  1.25,
  1.5,
  1.75,
  2.0,
  2.25,
  2.5,
  2.75,
  3.0,
  4.0,
  5.0,
] as const;

export const NON_NUMERIC_STATUSES: readonly NonNumericStatus[] = [
  'INC',
  'IP',
  'DR',
  'WDRW',
] as const;

export const NON_NUMERIC_STATUS_LABELS: Record<NonNumericStatus, string> = {
  INC: 'Incomplete (INC)',
  IP: 'In Progress (IP)',
  DR: 'Dropped (DR)',
  WDRW: 'Withdrawn (WDRW)',
};

export const TERM_OPTIONS: { value: TermType; label: string }[] = [
  { value: '1st', label: '1st Semester' },
  { value: '2nd', label: '2nd Semester' },
  { value: 'midyear', label: 'Midyear' },
];

export const TERM_SHORT_LABELS: Record<TermType, string> = {
  '1st': '1st',
  '2nd': '2nd',
  midyear: 'Midyear',
};

export const ASSESSMENT_CATEGORY_TYPES: {
  value: AssessmentCategoryType;
  label: string;
}[] = [
  { value: 'quiz', label: 'Quiz' },
  { value: 'exam', label: 'Exam' },
  { value: 'laboratory', label: 'Laboratory' },
  { value: 'assignment', label: 'Assignment' },
  { value: 'project', label: 'Project' },
  { value: 'recitation', label: 'Recitation' },
  { value: 'activity', label: 'Activity' },
  { value: 'other', label: 'Other' },
];

export const CATEGORY_TYPE_LABELS: Record<AssessmentCategoryType, string> = {
  quiz: 'Quiz',
  exam: 'Exam',
  laboratory: 'Laboratory',
  assignment: 'Assignment',
  project: 'Project',
  recitation: 'Recitation',
  activity: 'Activity',
  other: 'Other',
};

export const GWA_DECIMAL_OPTIONS: GwaDecimals[] = [2, 3, 4];

export const YEAR_LEVEL_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  '5th Year',
  'Graduate',
];

export interface DefaultGradingRuleSeed {
  min_percent: number;
  max_percent: number;
  grade: number;
}

export const DEFAULT_MSUIIT_RULES: DefaultGradingRuleSeed[] = [
  { min_percent: 96.0, max_percent: 100.0, grade: 1.0 },
  { min_percent: 91.0, max_percent: 95.99, grade: 1.25 },
  { min_percent: 86.0, max_percent: 90.99, grade: 1.5 },
  { min_percent: 81.0, max_percent: 85.99, grade: 1.75 },
  { min_percent: 76.0, max_percent: 80.99, grade: 2.0 },
  { min_percent: 70.0, max_percent: 75.99, grade: 2.25 },
  { min_percent: 64.0, max_percent: 69.99, grade: 2.5 },
  { min_percent: 57.0, max_percent: 63.99, grade: 2.75 },
  { min_percent: 50.0, max_percent: 56.99, grade: 3.0 },
  { min_percent: 40.0, max_percent: 49.99, grade: 4.0 },
  { min_percent: 0.0, max_percent: 39.99, grade: 5.0 },
];

export function formatNumericGrade(grade: number | null | undefined): string {
  if (grade === null || grade === undefined || Number.isNaN(grade)) return '—';
  return grade.toFixed(2);
}

export function formatGwa(
  gwa: number | null | undefined,
  decimals: GwaDecimals = 2,
): string {
  if (gwa === null || gwa === undefined || Number.isNaN(gwa)) return '—';
  return gwa.toFixed(decimals);
}

export function isValidNumericGrade(val: number | null | undefined): boolean {
  if (val === null || val === undefined || Number.isNaN(val)) return false;
  return VALID_NUMERIC_GRADES.some((g) => Math.abs(g - val) < 0.001);
}

export function isValidUuid(id: string | undefined | null): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    id,
  );
}

export function formatUnits(units: number): string {
  return `${units} ${units === 1 ? 'unit' : 'units'}`;
}
