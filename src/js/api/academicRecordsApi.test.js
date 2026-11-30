import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./laravelAcademicRecordsApi.js', () => ({ getLaravelAcademicRecords: vi.fn() }))

import { getLaravelAcademicRecords } from './laravelAcademicRecordsApi.js'
import { loadAcademicRecords } from './academicRecordsApi.js'
import { session } from '../state/session.js'

describe('loadAcademicRecords', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    session.user = { id: 'student-id' }
    session.profile = null
  })

  it('normalizes final-grade relations and associates flat subject rows with semesters', async () => {
    const semesters = [
      { id: 'semester-one', academic_year: '2025-2026', term: 'First' },
      { id: 'semester-two', academic_year: '2025-2026', term: 'Second' }
    ]
    getLaravelAcademicRecords.mockResolvedValue({
      profile: { id: 'student-id', gwa_decimals: 3 },
      semesters,
      standing: { gwa: 1.5, total_units_counted: 12, total_units_uncounted: 2, uncounted: [] },
      subjects: [
        {
          id: 'subject-one', semester_id: 'semester-one', units: 3,
          final_grade: { grade_value: 1.25, source: 'computed' },
          assessment_categories: [{ id: 'category-one', name: 'Quizzes' }],
          assessments: [{ id: 'assessment-one', name: 'Quiz 1' }]
        },
        { id: 'subject-inc', semester_id: 'semester-one', units: 2, final_grade: { status: 'INC', source: 'manual' } },
        { id: 'subject-two', semester_id: 'semester-two', units: 1, final_grade: { grade_value: 3, source: 'manual' } },
        { id: 'subject-no-grade', semester_id: 'semester-two', units: 2, final_grade: null }
      ]
    })

    const records = await loadAcademicRecords()

    expect(records.profile.gwa_decimals).toBe(3)
    expect(session.profile).toEqual(records.profile)
    expect(records.standing.totalUnitsCounted).toBe(12)
    expect(records.subjects[0].assessment_categories).toMatchObject([{ id: 'category-one' }])
    expect(records.subjects[0].assessments).toMatchObject([{ id: 'assessment-one' }])
    expect(records.semesterRecords).toHaveLength(2)
    expect(records.subjects).toMatchObject([
      { id: 'subject-one', semester_id: 'semester-one', final_grade: { grade_value: 1.25 } },
      { id: 'subject-inc', semester_id: 'semester-one', final_grade: { status: 'INC' } },
      { id: 'subject-two', semester_id: 'semester-two', final_grade: { grade_value: 3 } },
      { id: 'subject-no-grade', semester_id: 'semester-two', final_grade: null }
    ])
    expect(records.semesterRecords[1].subjects).toHaveLength(2)
    expect(getLaravelAcademicRecords).toHaveBeenCalledTimes(1)
  })

  it('propagates Laravel academic records API errors', async () => {
    const error = new Error('API unavailable')
    getLaravelAcademicRecords.mockRejectedValue(error)
    await expect(loadAcademicRecords()).rejects.toBe(error)
  })
})
