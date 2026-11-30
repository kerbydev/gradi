import { getLaravelAcademicRecords } from './laravelAcademicRecordsApi.js'
import { session } from '../state/session.js'

function normalizeFinalGrade(subject) {
  const grades = subject.final_grades
  const finalGrade = Array.isArray(grades) ? grades[0] ?? null : grades ?? subject.final_grade ?? null
  return { ...subject, final_grade: finalGrade }
}

export async function loadAcademicRecords() {
  const { profile, semesters, subjects: allSubjects, standing } = await getLaravelAcademicRecords()
  if (profile && profile.id === session.user?.id) session.profile = profile
  const semesterRecords = semesters.map(semester => ({
    semester,
    subjects: allSubjects
      .filter(subject => subject.semester_id === semester.id)
      .map(normalizeFinalGrade)
  }))
  const subjects = semesterRecords.flatMap(({ semester, subjects: semesterSubjects }) =>
    semesterSubjects.map(subject => ({ ...subject, semester_id: semester.id }))
  )
  const normalizedStanding = standing ? {
    ...standing,
    totalUnitsCounted: standing.total_units_counted,
    totalUnitsUncounted: standing.total_units_uncounted
  } : undefined

  return {
    profile,
    standing: normalizedStanding,
    semesters,
    semesterRecords,
    subjects
  }
}
