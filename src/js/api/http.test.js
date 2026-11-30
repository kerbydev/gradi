import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../supabase.js', () => ({
  supabase: {
    auth: {
      getSession: vi.fn()
    }
  }
}))

import { apiRequest, getApiBaseUrl } from './http.js'
import { supabase } from '../supabase.js'

describe('apiRequest', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('returns JSON and uses a Supabase access token when authenticated', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'test-token' } },
      error: null
    })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )))

    await expect(apiRequest('/api/test', { authenticated: true })).resolves.toEqual({ success: true })

    const [, options] = vi.mocked(fetch).mock.calls[0]
    expect(options.headers.get('Authorization')).toBe('Bearer test-token')
  })

  it('throws a readable HTTP error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ message: 'Not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )))

    await expect(apiRequest('/api/missing')).rejects.toThrow('Not found')
  })

  it('serializes JSON request bodies', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )))
    const body = { academic_year: '2025-2026' }

    await apiRequest('/api/semesters', { method: 'POST', body })

    const [, options] = vi.mocked(fetch).mock.calls[0]
    expect(options.body).toBe(JSON.stringify(body))
    expect(options.headers.get('Content-Type')).toBe('application/json')
  })

  it('uses the configurable API base URL', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:8000')
  })
})
