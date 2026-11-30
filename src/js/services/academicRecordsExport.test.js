import { describe, expect, it } from 'vitest'
import { buildAcademicRecordsExport } from './academicRecordsExport.js'

describe('buildAcademicRecordsExport', () => {
  it('preserves final grades, statuses, assessments, and grading profiles', () => {
    const finalGrade = { grade_value: null, status: 'INC', source: 'manual' }
    const subject = {
      id: 'subject-1',
      semester_id: 'semester-1',
      final_grade: finalGrade,
      assessments: [{ id: 'assessment-1', name: 'Quiz 1' }]
    }
    const gradingProfiles = [{ id: 'profile-1', grading_rules: [{ grade: 1 }] }]

    const result = buildAcademicRecordsExport({
      exportedAt: '2026-11-29T00:00:00.000Z',
      profile: { id: 'student-1' },
      semesters: [{ id: 'semester-1' }],
      subjects: [subject],
      gradingProfiles
    })

    expect(result.subjects[0]).toEqual(subject)
    expect(result.subjects[0].final_grade).toBe(finalGrade)
    expect(result.grading_profiles).toBe(gradingProfiles)
  })
})
