import { supabase } from '../supabase.js'

export function getApiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '')
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {})
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const hasJsonBody = options.body !== undefined && typeof options.body !== 'string' && !isFormData
  if (hasJsonBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (options.authenticated) {
    const { data, error } = await supabase?.auth.getSession() || { data: null, error: null }
    if (error) throw error
    if (data?.session?.access_token) {
      headers.set('Authorization', `Bearer ${data.session.access_token}`)
    }
  }

  let response
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      body: hasJsonBody ? JSON.stringify(options.body) : options.body,
      headers
    })
  } catch {
    throw new Error('Could not reach the Gradi API. Check that the backend is running.')
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message = typeof payload === 'object' && payload?.message
      ? payload.message
      : `The Gradi API returned HTTP ${response.status}.`
    throw new Error(message)
  }

  return payload
}
