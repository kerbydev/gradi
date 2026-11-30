import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))

import { apiRequest } from './http.js'
import { getLaravelAcademicRecords } from './laravelAcademicRecordsApi.js'

describe('getLaravelAcademicRecords', () => {
  beforeEach(() => vi.resetAllMocks())

  it('requests authenticated records and returns valid multiple-semester data', async () => {
    const data = {
      semesters: [{ id: 'one' }, { id: 'two' }],
      subjects: [
        { id: 'graded', semester_id: 'one', final_grade: { grade_value: 1.25 } },
        { id: 'inc', semester_id: 'two', final_grade: { status: 'INC' } },
        { id: 'ungraded', semester_id: 'two', final_grade: null }
      ]
    }
    apiRequest.mockResolvedValue({ success: true, data })

    await expect(getLaravelAcademicRecords()).resolves.toEqual(data)
    expect(apiRequest).toHaveBeenCalledWith('/api/academic-records', { authenticated: true })
  })

  it('rejects invalid response shapes with a useful error', async () => {
    apiRequest.mockResolvedValue({ success: true, data: { semesters: [], subjects: null } })

    await expect(getLaravelAcademicRecords()).rejects.toThrow('invalid academic records response')
  })

  it('propagates API errors', async () => {
    apiRequest.mockRejectedValue(new Error('The Gradi API returned HTTP 500.'))

    await expect(getLaravelAcademicRecords()).rejects.toThrow('HTTP 500')
  })
})
