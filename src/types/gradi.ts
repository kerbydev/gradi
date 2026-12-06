export type TermType = '1st' | '2nd' | 'midyear';
export type SemesterStatus = 'active' | 'archived';
export type TrackingMode = 'assessments' | 'manual';
export type WeightingMode = 'individual' | 'category';
export type AssessmentCategoryType =
  | 'quiz'
  | 'exam'
  | 'laboratory'
  | 'assignment'
  | 'project'
  | 'recitation'
  | 'activity'
  | 'other';

export type InputMethod = 'raw' | 'percent';
export type NonNumericStatus = 'INC' | 'IP' | 'DR' | 'WDRW';
export type FinalGradeSource = 'computed' | 'manual';
export type GwaDecimals = 2 | 3 | 4;

export interface UserSession {
  user: {
    id: string;
    email: string;
    full_name?: string;
  };
  access_token: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  university: string;
  program: string;
  year_level: string;
  gwa_decimals: GwaDecimals;
  active_semester_id: string | null;
  default_grading_profile_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Semester {
  id: string;
  user_id: string;
  academic_year: string;
  term: TermType;
  start_date: string;
  end_date: string | null;
  status: SemesterStatus;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  semester_id: string;
  code: string;
  name: string;
  units: number;
  instructor: string | null;
  tracking_mode: TrackingMode;
  weighting_mode: WeightingMode;
  counts_in_gwa: boolean;
  grading_profile_id: string | null;
  final_grade: number | null;
  final_status: NonNumericStatus | null;
  final_grade_source: FinalGradeSource | null;
  created_at: string;
  updated_at: string;
}

export interface AssessmentCategory {
  id: string;
  user_id: string;
  subject_id: string;
  name: string;
  type: AssessmentCategoryType;
  weight: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Assessment {
  id: string;
  user_id: string;
  subject_id: string;
  category_id: string;
  name: string;
  input_method: InputMethod;
  score: number | null;
  total_points: number | null;
  percentage: number | null;
  weight: number;
  due_date: string | null;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GradingProfile {
  id: string;
  user_id: string;
  name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface GradingRule {
  id: string;
  user_id: string;
  grading_profile_id: string;
  min_percent: number;
  max_percent: number;
  grade: number;
  created_at: string;
  updated_at: string;
}

export interface ActivityUpdate {
  id: string;
  user_id: string;
  kind: 'subject_added' | 'assessment_completed' | 'final_grade_updated';
  title: string;
  subtitle: string;
  subject_id?: string;
  timestamp: string;
}

export interface CategorySummary {
  categoryId: string;
  relativeWeightSum: number;
  completedRelativeWeight: number;
  currentAverage: number | null;
  isRelativeWeightValid: boolean;
}

export interface SubjectStanding {
  currentAverage: number | null;
  earnedContribution: number;
  completedWeight: number;
  remainingWeight: number;
  configuredWeight: number;
  unconfiguredWeight: number;
  projectedPercentage: number | null;
  totalAssessments: number;
  completedAssessments: number;
  isWeightTotalValid: boolean;
  weightWarnings: string[];
  categorySummaries: Record<string, CategorySummary>;
}

export type TargetStatus =
  | 'invalid_target'
  | 'achieved'
  | 'achievable'
  | 'impossible'
  | 'no_remaining';

export interface TargetPlanResult {
  status: TargetStatus;
  requiredAverage: number | null;
  remainingWeight: number;
  earnedContribution: number;
  weightsIncomplete: boolean;
  configuredWeight: number;
  message: string;
}

export interface GwaSubjectItem {
  subject: Subject;
  effectiveGrade: number | null;
  effectiveStatus: NonNumericStatus | null;
  isOverridden: boolean;
  isCounted: boolean;
  exclusionReason: string | null;
}

export interface GwaSummary {
  gwa: number | null;
  countedUnits: number;
  uncountedUnits: number;
  countedSubjectCount: number;
  uncountedSubjectCount: number;
  items: GwaSubjectItem[];
  excludedItems: GwaSubjectItem[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
