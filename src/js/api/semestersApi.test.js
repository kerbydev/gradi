import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../supabase.js', () => ({ supabase: {} }))
vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))
vi.mock('./profileApi.js', () => ({ getProfile: vi.fn() }))

import { apiRequest } from './http.js'
import { getProfile } from './profileApi.js'
import { session } from '../state/session.js'
import {
  createSemester,
  archiveSemester,
  deleteSemester,
  getSemesterContext,
  listSemesters,
  setActiveSemester,
  updateSemester
} from './semestersApi.js'

describe('semestersApi', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    session.activeSemester = null
    session.profile = null
  })

  it('loads semesters and selects the profile semester', async () => {
    const semesters = [{ id: 'first', status: 'archived' }, { id: 'second', status: 'active' }]
    apiRequest.mockResolvedValue({ success: true, data: semesters })
    getProfile.mockResolvedValue({ active_semester_id: 'first' })

    const context = await getSemesterContext()

    expect(context.selected).toBe(semesters[0])
    expect(session.activeSemester).toBe(semesters[0])
  })

  it('creates and updates semesters using the authenticated Laravel API', async () => {
    apiRequest.mockResolvedValue({ success: true, data: { id: 'semester-id' } })
    const values = { academic_year: '2025-2026', term: '1st', start_date: '2025-08-01' }

    await createSemester(values)
    await updateSemester('semester-id', { status: 'archived' })

    expect(apiRequest).toHaveBeenNthCalledWith(1, '/api/semesters', {
      method: 'POST', body: values, authenticated: true
    })
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/api/semesters/semester-id', {
      method: 'PATCH', body: { status: 'archived' }, authenticated: true
    })
  })

  it('activates and deletes semesters and updates local active context', async () => {
    const semester = { id: 'semester-id', status: 'active' }
    apiRequest.mockResolvedValueOnce({ success: true, data: semester })
    await setActiveSemester(semester.id)
    expect(session.activeSemester).toBe(semester)

    apiRequest.mockResolvedValueOnce({ success: true, data: null })
    await deleteSemester(semester.id)
    expect(session.activeSemester).toBeNull()
    expect(apiRequest).toHaveBeenLastCalledWith('/api/semesters/semester-id', {
      method: 'DELETE', authenticated: true
    })
  })

  it('clears the active profile reference when archiving the active semester', async () => {
    const semester = { id: 'semester-id', status: 'archived' }
    session.activeSemester = { id: 'semester-id', status: 'active' }
    session.profile = { id: 'student-id', active_semester_id: 'semester-id' }
    apiRequest.mockResolvedValue({ success: true, data: semester })

    await archiveSemester('semester-id')

    expect(session.activeSemester).toBeNull()
    expect(session.profile.active_semester_id).toBeNull()
  })

  it('rejects malformed list responses', async () => {
    apiRequest.mockResolvedValue({ success: true, data: {} })

    await expect(listSemesters()).rejects.toThrow('invalid list')
  })
})
