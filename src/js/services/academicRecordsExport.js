export function buildAcademicRecordsExport({ exportedAt, profile, semesters, subjects, gradingProfiles }) {
  return {
    exported_at: exportedAt,
    profile,
    semesters,
    subjects,
    grading_profiles: gradingProfiles
  }
}
