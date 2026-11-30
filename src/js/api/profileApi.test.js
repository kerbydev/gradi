import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../supabase.js', () => ({ supabase: {} }))
vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))

import { apiRequest } from './http.js'
import { session } from '../state/session.js'
import { getProfile, updateProfile } from './profileApi.js'

describe('profileApi', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    session.profile = null
    session.user = { id: 'student-id' }
  })

  it('loads the profile through the authenticated Laravel API', async () => {
    const profile = { id: 'student-id', gwa_decimals: 3 }
    apiRequest.mockResolvedValue({ success: true, data: profile })

    await expect(getProfile()).resolves.toEqual(profile)
    expect(apiRequest).toHaveBeenCalledWith('/api/profile', { authenticated: true })
  })

  it('shares an in-flight profile request for the same authenticated user', async () => {
    const profile = { id: 'student-id', gwa_decimals: 3 }
    let resolveRequest
    apiRequest.mockReturnValue(new Promise(resolve => { resolveRequest = resolve }))

    const first = getProfile()
    const second = getProfile()
    expect(apiRequest).toHaveBeenCalledTimes(1)
    resolveRequest({ success: true, data: profile })

    await expect(Promise.all([first, second])).resolves.toEqual([profile, profile])
  })

  it('updates profile data through Laravel without sending a user ID', async () => {
    const values = { full_name: 'Student', gwa_decimals: 2 }
    apiRequest.mockResolvedValue({ success: true, data: { id: 'student-id', ...values } })

    await updateProfile(values)

    expect(apiRequest).toHaveBeenCalledWith('/api/profile', {
      method: 'PATCH',
      body: values,
      authenticated: true
    })
  })

  it('rejects an invalid API response', async () => {
    apiRequest.mockResolvedValue({ success: false })

    await expect(getProfile()).rejects.toThrow('Invalid response')
  })
})
