import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))

import { apiRequest } from './http.js'
import { getHonorsEligibility, getScholarshipMatches, getScholarshipOpportunities } from './eligibilityApi.js'

describe('eligibilityApi', () => {
  beforeEach(() => vi.resetAllMocks())

  it('loads the informational honors checker through an authenticated endpoint', async () => {
    const data = { status: 'insufficient_information', standing: {}, missing_requirements: [] }
    apiRequest.mockResolvedValue({ success: true, data })

    await expect(getHonorsEligibility()).resolves.toEqual(data)
    expect(apiRequest).toHaveBeenCalledWith('/api/eligibility/honors', { authenticated: true })
  })

  it('loads scholarship data and user-specific academic screens', async () => {
    apiRequest
      .mockResolvedValueOnce({ success: true, data: [{ id: 'listed' }] })
      .mockResolvedValueOnce({ success: true, data: [{ scholarship_id: 'listed' }] })

    await expect(getScholarshipOpportunities()).resolves.toHaveLength(1)
    await expect(getScholarshipMatches()).resolves.toMatchObject([{ scholarship_id: 'listed' }])
    expect(apiRequest).toHaveBeenNthCalledWith(1, '/api/scholarships', { authenticated: true })
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/api/scholarships/matches', { authenticated: true })
  })

  it('rejects invalid API response shapes', async () => {
    apiRequest.mockResolvedValue({ success: true, data: null })

    await expect(getScholarshipOpportunities()).rejects.toThrow('invalid list')
  })
})
