import { computeAssessmentPercentage } from '@/services/calculations';
import { DEFAULT_MSUIIT_RULES, isValidNumericGrade } from '@/services/constants';
import { requireSupabase } from '@/supabase';
import type {
  ActivityUpdate,
  Assessment,
  AssessmentCategory,
  AssessmentCategoryType,
  FinalGradeSource,
  GradingProfile,
  GradingRule,
  GwaDecimals,
  InputMethod,
  NonNumericStatus,
  Profile,
  Semester,
  SemesterStatus,
  Subject,
  TermType,
  TrackingMode,
  WeightingMode,
} from '@/types/gradi';

export interface WorkspaceSnapshot {
  profile: Profile;
  semesters: Semester[];
  subjects: Subject[];
  categories: AssessmentCategory[];
  assessments: Assessment[];
  gradingProfiles: GradingProfile[];
  gradingRules: GradingRule[];
  activityUpdates: ActivityUpdate[];
}

function dataErrorMessage(error: unknown, fallback: string): string {
  const err = error as { code?: string; message?: string } | null;
  if (err?.code === '23505') return 'A record with these details already exists.';
  if (
    err?.code === '23514' ||
    err?.code === '22P02' ||
    err?.code === '22007'
  ) {
    return 'Some values are invalid. Review the form and try again.';
  }
  if (err?.code === '42501') {
    return 'You do not have permission to make this change.';
  }
  if (err?.code === 'P0002') {
    return 'The record no longer exists or is not accessible.';
  }
  return err?.message || fallback;
}

function normalizeFinalGradeRow(raw: unknown): {
  grade_value: number | null;
  status: NonNumericStatus | null;
  source: FinalGradeSource | null;
  updated_at?: string;
} | null {
  const item = Array.isArray(raw) ? raw[0] : raw;
  if (!item || typeof item !== 'object') return null;
  const row = item as Record<string, unknown>;
  return {
    grade_value: row.grade_value != null ? Number(row.grade_value) : null,
    status: (row.status as NonNumericStatus | null) ?? null,
    source: (row.source as FinalGradeSource | null) ?? null,
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

function buildActivityUpdates(
  userId: string,
  subjects: Subject[],
  assessments: Assessment[],
  finalGradeTimestamps: Map<string, string>,
): ActivityUpdate[] {
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const events: ActivityUpdate[] = [];

  for (const s of subjects) {
    if (s.created_at) {
      events.push({
        id: `subj-${s.id}`,
        user_id: userId,
        kind: 'subject_added',
        title: 'Subject added',
        subtitle: `${s.code} · ${s.name}`,
        subject_id: s.id,
        timestamp: s.created_at,
      });
    }
    const fgUpdated = finalGradeTimestamps.get(s.id);
    if (fgUpdated && (s.final_status !== null || s.final_grade !== null)) {
      const display =
        s.final_status !== null
          ? s.final_status
          : s.final_grade !== null
            ? s.final_grade.toFixed(2)
            : '';
      events.push({
        id: `fg-${s.id}`,
        user_id: userId,
        kind: 'final_grade_updated',
        title: 'Final grade updated',
        subtitle: `${s.code} · Saved ${display}`,
        subject_id: s.id,
        timestamp: fgUpdated,
      });
    }
  }

  for (const a of assessments) {
    if (!a.is_completed) continue;
    const subj = subjectById.get(a.subject_id);
    const pct = computeAssessmentPercentage(a);
    const ts = a.updated_at || a.created_at;
    if (!ts) continue;
    events.push({
      id: `ass-${a.id}`,
      user_id: userId,
      kind: 'assessment_completed',
      title: 'Assessment completed',
      subtitle: `${subj?.code ?? 'Subject'} · ${a.name}${pct !== null ? ` (${pct.toFixed(2)}%)` : ''}`,
      subject_id: a.subject_id,
      timestamp: ts,
    });
  }

  return events
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 12);
}

export async function fetchWorkspaceSnapshot(
  userId: string,
): Promise<WorkspaceSnapshot> {
  const client = requireSupabase();

  const [
    authRes,
    profileRes,
    semestersRes,
    subjectsRes,
    categoriesRes,
    assessmentsRes,
    gradingProfilesRes,
  ] = await Promise.all([
    client.auth.getUser(),
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client
      .from('semesters')
      .select('*')
      .order('start_date', { ascending: false })
      .order('academic_year', { ascending: false }),
    client
      .from('subjects')
      .select('*, final_grades(*)')
      .order('code', { ascending: true }),
    client
      .from('assessment_categories')
      .select('*')
      .order('created_at', { ascending: true }),
    client
      .from('assessments')
      .select('*')
      .order('created_at', { ascending: true }),
    client
      .from('grading_profiles')
      .select('*, grading_rules(*)')
      .order('created_at', { ascending: true }),
  ]);

  if (profileRes.error && profileRes.error.code !== 'PGRST116') {
    throw new Error(dataErrorMessage(profileRes.error, 'Could not load profile.'));
  }
  if (semestersRes.error) {
    throw new Error(dataErrorMessage(semestersRes.error, 'Could not load semesters.'));
  }
  if (subjectsRes.error) {
    throw new Error(dataErrorMessage(subjectsRes.error, 'Could not load subjects.'));
  }
  if (categoriesRes.error) {
    throw new Error(dataErrorMessage(categoriesRes.error, 'Could not load categories.'));
  }
  if (assessmentsRes.error) {
    throw new Error(dataErrorMessage(assessmentsRes.error, 'Could not load assessments.'));
  }
  if (gradingProfilesRes.error) {
    throw new Error(
      dataErrorMessage(gradingProfilesRes.error, 'Could not load grading profiles.'),
    );
  }

  let profileRow = profileRes.data;
  if (!profileRow) {
    const { data: createdProfile, error: upsertErr } = await client
      .from('profiles')
      .upsert(
        {
          id: userId,
          full_name:
            typeof authRes.data.user?.user_metadata?.full_name === 'string'
              ? authRes.data.user.user_metadata.full_name
              : '',
          university: 'MSU-IIT',
          gwa_decimals: 2,
        },
        { onConflict: 'id' },
      )
      .select()
      .single();
    if (upsertErr) {
      throw new Error(dataErrorMessage(upsertErr, 'Could not initialize profile.'));
    }
    profileRow = createdProfile;
  }

  let rawProfiles = gradingProfilesRes.data ?? [];
  const defaultProfile =
    rawProfiles.find((gp) => gp.is_default) ?? rawProfiles[0] ?? null;

  // Ensure a brand-new user's default grading profile has the standard MSU-IIT scale if empty
  if (
    defaultProfile &&
    (!Array.isArray(defaultProfile.grading_rules) ||
      defaultProfile.grading_rules.length === 0)
  ) {
    const { data: insertedRules, error: seedErr } = await client
      .from('grading_rules')
      .insert(
        DEFAULT_MSUIIT_RULES.map((r) => ({
          grading_profile_id: defaultProfile.id,
          min_percent: r.min_percent,
          max_percent: r.max_percent,
          grade: r.grade,
        })),
      )
      .select();
    if (!seedErr && insertedRules) {
      rawProfiles = rawProfiles.map((gp) =>
        gp.id === defaultProfile.id
          ? { ...gp, grading_rules: insertedRules }
          : gp,
      );
    }
  }

  const gradingProfiles: GradingProfile[] = rawProfiles.map((gp) => ({
    id: gp.id,
    user_id: gp.user_id,
    name: gp.name,
    is_default: Boolean(gp.is_default),
    created_at: gp.created_at,
    updated_at: gp.updated_at,
  }));

  const gradingRules: GradingRule[] = rawProfiles
    .flatMap((gp) =>
      Array.isArray(gp.grading_rules)
        ? gp.grading_rules.map((r: Record<string, unknown>) => ({
            id: String(r.id),
            user_id: String(r.user_id),
            grading_profile_id: String(r.grading_profile_id),
            min_percent: Number(r.min_percent),
            max_percent: Number(r.max_percent),
            grade: Number(r.grade),
            created_at: String(r.created_at),
            updated_at: String(r.updated_at),
          }))
        : [],
    )
    .sort((a, b) => b.min_percent - a.min_percent);

  const termRank: Record<TermType, number> = {
    midyear: 3,
    '2nd': 2,
    '1st': 1,
  };

  const semesters: Semester[] = (semestersRes.data ?? [])
    .map((s) => ({
      id: s.id,
      user_id: s.user_id,
      academic_year: s.academic_year,
      term: s.term as TermType,
      start_date: s.start_date,
      end_date: s.end_date ?? null,
      status: s.status as SemesterStatus,
      created_at: s.created_at,
      updated_at: s.updated_at,
    }))
    .sort((a, b) => {
      if (a.academic_year !== b.academic_year) {
        return b.academic_year.localeCompare(a.academic_year);
      }
      return termRank[b.term] - termRank[a.term];
    });

  const finalGradeTimestamps = new Map<string, string>();
  const subjects: Subject[] = (subjectsRes.data ?? []).map((s) => {
    const fg = normalizeFinalGradeRow(s.final_grades);
    if (fg?.updated_at) {
      finalGradeTimestamps.set(s.id, fg.updated_at);
    }
    return {
      id: s.id,
      user_id: s.user_id,
      semester_id: s.semester_id,
      code: s.code,
      name: s.name,
      units: Number(s.units),
      instructor: s.instructor ?? null,
      tracking_mode: s.tracking_mode as TrackingMode,
      weighting_mode: s.weighting_mode as WeightingMode,
      counts_in_gwa: s.counts_in_gwa !== false,
      grading_profile_id: s.grading_profile_id ?? null,
      final_grade: fg?.grade_value ?? null,
      final_status: fg?.status ?? null,
      final_grade_source: fg?.source ?? null,
      created_at: s.created_at,
      updated_at: s.updated_at,
    };
  });

  const categories: AssessmentCategory[] = (categoriesRes.data ?? []).map(
    (c, index) => ({
      id: c.id,
      user_id: c.user_id,
      subject_id: c.subject_id,
      name: c.name,
      type: c.type as AssessmentCategoryType,
      weight: c.weight != null ? Number(c.weight) : 0,
      sort_order: index + 1,
      created_at: c.created_at,
      updated_at: c.updated_at,
    }),
  );

  const assessments: Assessment[] = (assessmentsRes.data ?? []).map((a) => ({
    id: a.id,
    user_id: a.user_id,
    subject_id: a.subject_id,
    category_id: a.category_id,
    name: a.name,
    input_method: a.input_method as InputMethod,
    score: a.score != null ? Number(a.score) : null,
    total_points: a.total_points != null ? Number(a.total_points) : null,
    percentage: a.percentage != null ? Number(a.percentage) : null,
    weight: Number(a.weight),
    due_date: a.due_date ?? null,
    is_completed: Boolean(a.is_completed),
    completed_at: a.is_completed ? a.updated_at : null,
    created_at: a.created_at,
    updated_at: a.updated_at,
  }));

  const profile: Profile = {
    id: profileRow.id,
    email: authRes.data.user?.email ?? '',
    full_name: profileRow.full_name ?? '',
    university: profileRow.university || 'MSU-IIT',
    program: profileRow.program ?? '',
    year_level: profileRow.year_level ?? '1st Year',
    gwa_decimals: ([2, 3, 4].includes(Number(profileRow.gwa_decimals))
      ? Number(profileRow.gwa_decimals)
      : 2) as GwaDecimals,
    active_semester_id: profileRow.active_semester_id ?? null,
    default_grading_profile_id:
      gradingProfiles.find((g) => g.is_default)?.id ??
      gradingProfiles[0]?.id ??
      null,
    created_at: profileRow.created_at,
    updated_at: profileRow.updated_at,
  };

  return {
    profile,
    semesters,
    subjects,
    categories,
    assessments,
    gradingProfiles,
    gradingRules,
    activityUpdates: buildActivityUpdates(
      userId,
      subjects,
      assessments,
      finalGradeTimestamps,
    ),
  };
}

export async function updateProfile(
  userId: string,
  updates: Partial<
    Pick<
      Profile,
      | 'full_name'
      | 'university'
      | 'program'
      | 'year_level'
      | 'gwa_decimals'
      | 'active_semester_id'
      | 'default_grading_profile_id'
    >
  >,
): Promise<void> {
  const client = requireSupabase();

  if (updates.default_grading_profile_id) {
    const { error: rpcErr } = await client.rpc(
      'set_default_grading_profile',
      { p_profile_id: updates.default_grading_profile_id },
    );
    if (rpcErr) {
      throw new Error(
        dataErrorMessage(rpcErr, 'Could not update default grading profile.'),
      );
    }
  }

  const dbUpdates: Record<string, unknown> = {};
  if (updates.full_name !== undefined) dbUpdates.full_name = updates.full_name;
  if (updates.university !== undefined) dbUpdates.university = updates.university;
  if (updates.program !== undefined) {
    dbUpdates.program = updates.program.trim() || null;
  }
  if (updates.year_level !== undefined) {
    dbUpdates.year_level = updates.year_level.trim() || null;
  }
  if (updates.gwa_decimals !== undefined) {
    dbUpdates.gwa_decimals = Number(updates.gwa_decimals);
  }
  if (updates.active_semester_id !== undefined) {
    dbUpdates.active_semester_id = updates.active_semester_id;
  }

  if (Object.keys(dbUpdates).length > 0) {
    const { error } = await client
      .from('profiles')
      .update(dbUpdates)
      .eq('id', userId);
    if (error) {
      throw new Error(dataErrorMessage(error, 'Could not update profile.'));
    }
  }
}

export async function createSemester(
  _userId: string,
  input: {
    academic_year: string;
    term: TermType;
    start_date: string;
    end_date: string | null;
    status: SemesterStatus;
  },
): Promise<Semester> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('create_semester', {
    p_academic_year: input.academic_year.trim(),
    p_term: input.term,
    p_start_date: input.start_date,
    p_end_date: input.end_date || null,
    p_status: input.status || 'archived',
  });
  if (error) {
    if (error.code === '23505') {
      throw new Error('A semester for this academic year and term already exists.');
    }
    throw new Error(dataErrorMessage(error, 'Could not create semester.'));
  }
  const row = Array.isArray(data) ? data[0] : data;
  return row as Semester;
}

export async function updateSemester(
  _userId: string,
  semesterId: string,
  input: Partial<{
    academic_year: string;
    term: TermType;
    start_date: string;
    end_date: string | null;
    status: SemesterStatus;
  }>,
): Promise<Semester> {
  const client = requireSupabase();
  const values: Record<string, unknown> = {};
  if (input.academic_year !== undefined) {
    values.academic_year = input.academic_year.trim();
  }
  if (input.term !== undefined) values.term = input.term;
  if (input.start_date !== undefined) values.start_date = input.start_date;
  if (input.end_date !== undefined) values.end_date = input.end_date || null;

  if (input.status === 'archived') {
    values.status = 'archived';
  }

  let updatedRow: Semester | null = null;
  if (Object.keys(values).length > 0) {
    const { data, error } = await client
      .from('semesters')
      .update(values)
      .eq('id', semesterId)
      .select()
      .single();
    if (error) {
      if (error.code === '23505') {
        throw new Error('A semester for this academic year and term already exists.');
      }
      throw new Error(dataErrorMessage(error, 'Could not update semester.'));
    }
    updatedRow = data as Semester;
  }

  if (input.status === 'active') {
    const { data, error } = await client.rpc('set_active_semester', {
      p_semester_id: semesterId,
    });
    if (error) {
      throw new Error(dataErrorMessage(error, 'Could not activate semester.'));
    }
    const row = Array.isArray(data) ? data[0] : data;
    updatedRow = row as Semester;
  }

  if (!updatedRow) {
    throw new Error('Could not update semester.');
  }
  return updatedRow;
}

export async function setActiveSemester(
  userId: string,
  semesterId: string,
  alsoActivateStatus = true,
): Promise<void> {
  const client = requireSupabase();
  if (alsoActivateStatus) {
    const { error } = await client.rpc('set_active_semester', {
      p_semester_id: semesterId,
    });
    if (error) {
      throw new Error(dataErrorMessage(error, 'Could not set active semester.'));
    }
    return;
  }
  await updateProfile(userId, { active_semester_id: semesterId });
}

export async function deleteSemester(
  _userId: string,
  semesterId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('semesters').delete().eq('id', semesterId);
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not delete semester.'));
  }
}

export async function createSubject(
  _userId: string,
  input: {
    semester_id: string;
    code: string;
    name: string;
    units: number;
    instructor: string | null;
    tracking_mode: TrackingMode;
    weighting_mode: WeightingMode;
    counts_in_gwa: boolean;
  },
): Promise<Subject> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('subjects')
    .insert({
      semester_id: input.semester_id,
      code: input.code.trim(),
      name: input.name.trim(),
      units: Number(input.units),
      instructor: input.instructor?.trim() || null,
      tracking_mode: input.tracking_mode,
      weighting_mode: input.weighting_mode,
      counts_in_gwa: input.counts_in_gwa,
    })
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not create subject.'));
  }
  return {
    ...(data as Subject),
    units: Number(data.units),
    final_grade: null,
    final_status: null,
    final_grade_source: null,
  };
}

export async function updateSubject(
  _userId: string,
  subjectId: string,
  input: Partial<{
    code: string;
    name: string;
    units: number;
    instructor: string | null;
    tracking_mode: TrackingMode;
    weighting_mode: WeightingMode;
    counts_in_gwa: boolean;
    grading_profile_id: string | null;
  }>,
): Promise<Subject> {
  const client = requireSupabase();
  const values: Record<string, unknown> = {};
  if (input.code !== undefined) values.code = input.code.trim();
  if (input.name !== undefined) values.name = input.name.trim();
  if (input.units !== undefined) values.units = Number(input.units);
  if (input.instructor !== undefined) {
    values.instructor = input.instructor?.trim() || null;
  }
  if (input.tracking_mode !== undefined) {
    values.tracking_mode = input.tracking_mode;
  }
  if (input.weighting_mode !== undefined) {
    values.weighting_mode = input.weighting_mode;
  }
  if (input.counts_in_gwa !== undefined) {
    values.counts_in_gwa = input.counts_in_gwa;
  }
  if (input.grading_profile_id !== undefined) {
    values.grading_profile_id = input.grading_profile_id;
  }

  const { data, error } = await client
    .from('subjects')
    .update(values)
    .eq('id', subjectId)
    .select('*, final_grades(*)')
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not update subject.'));
  }
  const fg = normalizeFinalGradeRow(data.final_grades);
  return {
    ...(data as Subject),
    units: Number(data.units),
    final_grade: fg?.grade_value ?? null,
    final_status: fg?.status ?? null,
    final_grade_source: fg?.source ?? null,
  };
}

export async function saveSubjectFinalGrade(
  _userId: string,
  subjectId: string,
  input: {
    final_grade: number | null;
    final_status: NonNumericStatus | null;
    final_grade_source: FinalGradeSource;
    percent_basis?: number | null;
  },
): Promise<void> {
  const client = requireSupabase();

  if (input.final_status !== null && input.final_grade !== null) {
    throw new Error('Cannot set both a numeric grade and a status.');
  }
  if (input.final_grade !== null && !isValidNumericGrade(input.final_grade)) {
    throw new Error('Invalid Philippine numeric grade.');
  }

  if (input.final_grade === null && input.final_status === null) {
    const { error } = await client
      .from('final_grades')
      .delete()
      .eq('subject_id', subjectId);
    if (error) {
      throw new Error(dataErrorMessage(error, 'Could not clear final grade.'));
    }
    return;
  }

  const { error } = await client.from('final_grades').upsert(
    {
      subject_id: subjectId,
      grade_value: input.final_grade,
      status: input.final_status,
      source: input.final_grade_source,
      percent_basis:
        input.final_grade_source === 'computed' && input.percent_basis != null
          ? Number(input.percent_basis)
          : null,
    },
    { onConflict: 'subject_id' },
  );
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not save final grade.'));
  }
}

export async function deleteSubject(
  _userId: string,
  subjectId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('subjects').delete().eq('id', subjectId);
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not delete subject.'));
  }
}

export async function createCategory(
  _userId: string,
  input: {
    subject_id: string;
    name: string;
    type: AssessmentCategoryType;
    weight: number;
  },
): Promise<AssessmentCategory> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('assessment_categories')
    .insert({
      subject_id: input.subject_id,
      name: input.name.trim(),
      type: input.type,
      weight: input.weight != null ? Number(input.weight) : null,
    })
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not create category.'));
  }
  return {
    ...(data as AssessmentCategory),
    weight: data.weight != null ? Number(data.weight) : 0,
    sort_order: 1,
  };
}

export async function updateCategory(
  _userId: string,
  categoryId: string,
  input: Partial<{
    name: string;
    type: AssessmentCategoryType;
    weight: number;
  }>,
): Promise<AssessmentCategory> {
  const client = requireSupabase();
  const values: Record<string, unknown> = {};
  if (input.name !== undefined) values.name = input.name.trim();
  if (input.type !== undefined) values.type = input.type;
  if (input.weight !== undefined) values.weight = Number(input.weight);

  const { data, error } = await client
    .from('assessment_categories')
    .update(values)
    .eq('id', categoryId)
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not update category.'));
  }
  return {
    ...(data as AssessmentCategory),
    weight: data.weight != null ? Number(data.weight) : 0,
    sort_order: 1,
  };
}

export async function deleteCategory(
  _userId: string,
  categoryId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('assessment_categories')
    .delete()
    .eq('id', categoryId);
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not delete category.'));
  }
}

export async function createAssessment(
  _userId: string,
  input: {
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
  },
): Promise<Assessment> {
  const client = requireSupabase();
  const computedPct = computeAssessmentPercentage(input);
  if (input.is_completed && computedPct === null) {
    throw new Error('Cannot mark completed without a valid score or percentage.');
  }

  // Enforce schema CHECK constraints:
  // raw -> score & total_points only, percentage MUST be null
  // percent -> percentage only, score & total_points MUST be null
  const payload = {
    subject_id: input.subject_id,
    category_id: input.category_id,
    name: input.name.trim(),
    input_method: input.input_method,
    score: input.input_method === 'raw' ? input.score : null,
    total_points: input.input_method === 'raw' ? input.total_points : null,
    percentage: input.input_method === 'percent' ? input.percentage : null,
    weight: Number(input.weight),
    due_date: input.due_date || null,
    is_completed: input.is_completed,
  };

  const { data, error } = await client
    .from('assessments')
    .insert(payload)
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not add assessment.'));
  }
  return {
    ...(data as Assessment),
    score: data.score != null ? Number(data.score) : null,
    total_points: data.total_points != null ? Number(data.total_points) : null,
    percentage: data.percentage != null ? Number(data.percentage) : null,
    weight: Number(data.weight),
    completed_at: data.is_completed ? data.updated_at : null,
  };
}

export async function updateAssessment(
  _userId: string,
  assessmentId: string,
  input: {
    category_id: string;
    name: string;
    input_method: InputMethod;
    score: number | null;
    total_points: number | null;
    percentage: number | null;
    weight: number;
    due_date: string | null;
    is_completed: boolean;
  },
): Promise<Assessment> {
  const client = requireSupabase();
  const computedPct = computeAssessmentPercentage(input);
  if (input.is_completed && computedPct === null) {
    throw new Error('Cannot mark completed without a valid score or percentage.');
  }

  const payload = {
    category_id: input.category_id,
    name: input.name.trim(),
    input_method: input.input_method,
    score: input.input_method === 'raw' ? input.score : null,
    total_points: input.input_method === 'raw' ? input.total_points : null,
    percentage: input.input_method === 'percent' ? input.percentage : null,
    weight: Number(input.weight),
    due_date: input.due_date || null,
    is_completed: input.is_completed,
  };

  const { data, error } = await client
    .from('assessments')
    .update(payload)
    .eq('id', assessmentId)
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not update assessment.'));
  }
  return {
    ...(data as Assessment),
    score: data.score != null ? Number(data.score) : null,
    total_points: data.total_points != null ? Number(data.total_points) : null,
    percentage: data.percentage != null ? Number(data.percentage) : null,
    weight: Number(data.weight),
    completed_at: data.is_completed ? data.updated_at : null,
  };
}

export async function deleteAssessment(
  _userId: string,
  assessmentId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('assessments')
    .delete()
    .eq('id', assessmentId);
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not delete assessment.'));
  }
}

export async function createGradingRule(
  _userId: string,
  input: {
    grading_profile_id: string;
    min_percent: number;
    max_percent: number;
    grade: number;
  },
): Promise<GradingRule> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('grading_rules')
    .insert({
      grading_profile_id: input.grading_profile_id,
      min_percent: Number(input.min_percent),
      max_percent: Number(input.max_percent),
      grade: Number(input.grade),
    })
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not create grading rule.'));
  }
  return {
    ...(data as GradingRule),
    min_percent: Number(data.min_percent),
    max_percent: Number(data.max_percent),
    grade: Number(data.grade),
  };
}

export async function updateGradingRule(
  _userId: string,
  ruleId: string,
  input: {
    min_percent: number;
    max_percent: number;
    grade: number;
  },
): Promise<GradingRule> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('grading_rules')
    .update({
      min_percent: Number(input.min_percent),
      max_percent: Number(input.max_percent),
      grade: Number(input.grade),
    })
    .eq('id', ruleId)
    .select()
    .single();
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not update grading rule.'));
  }
  return {
    ...(data as GradingRule),
    min_percent: Number(data.min_percent),
    max_percent: Number(data.max_percent),
    grade: Number(data.grade),
  };
}

export async function deleteGradingRule(
  _userId: string,
  ruleId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('grading_rules').delete().eq('id', ruleId);
  if (error) {
    throw new Error(dataErrorMessage(error, 'Could not delete grading rule.'));
  }
}

export async function resetGradingRulesToDefault(
  _userId: string,
  gradingProfileId: string,
): Promise<void> {
  const client = requireSupabase();
  const { error: deleteErr } = await client
    .from('grading_rules')
    .delete()
    .eq('grading_profile_id', gradingProfileId);
  if (deleteErr) {
    throw new Error(
      dataErrorMessage(deleteErr, 'Could not reset existing grading rules.'),
    );
  }

  const { error: insertErr } = await client.from('grading_rules').insert(
    DEFAULT_MSUIIT_RULES.map((r) => ({
      grading_profile_id: gradingProfileId,
      min_percent: r.min_percent,
      max_percent: r.max_percent,
      grade: r.grade,
    })),
  );
  if (insertErr) {
    throw new Error(
      dataErrorMessage(insertErr, 'Could not restore default MSU-IIT rules.'),
    );
  }
}

export async function exportUserData(userId: string): Promise<string> {
  const snapshot = await fetchWorkspaceSnapshot(userId);
  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      app: 'Gradi',
      version: 1,
      ...snapshot,
    },
    null,
    2,
  );
}

export async function deleteAllUserAcademicData(_userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('clear_my_gradi_data');
  if (error) {
    throw new Error(
      dataErrorMessage(
        error,
        'Could not delete your Gradi data. Ensure the latest database schema is installed.',
      ),
    );
  }
}
