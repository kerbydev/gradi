import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))

import { apiRequest } from './http.js'
import { importAcademicRecords } from './academicRecordsImportApi.js'

describe('importAcademicRecords', () => {
  beforeEach(() => vi.resetAllMocks())

  it('sends the reviewed rows through an authenticated request', async () => {
    const rows = [{ academic_year: '2025-2026', term: '1st', code: 'CS 101' }]
    const result = { created_semesters: 1, created_subjects: 1, duplicates: [] }
    apiRequest.mockResolvedValue({ success: true, data: result })

    await expect(importAcademicRecords(rows)).resolves.toEqual(result)
    expect(apiRequest).toHaveBeenCalledWith('/api/academic-records/import', {
      method: 'POST', body: { rows }, authenticated: true
    })
  })

  it('rejects malformed API responses and propagates API errors', async () => {
    apiRequest.mockResolvedValue({ success: true, data: {} })
    await expect(importAcademicRecords([])).rejects.toThrow('invalid academic records import response')
    apiRequest.mockRejectedValue(new Error('API error'))
    await expect(importAcademicRecords([])).rejects.toThrow('API error')
  })
})
