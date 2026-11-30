import { supabase } from '../supabase.js'
import { session } from '../state/session.js'
import { apiRequest } from './http.js'

const profileRequests = new Map()

export async function getProfile() {
  if (!supabase) return null
  if (session.profile && session.profile.id === session.user?.id) return session.profile

  const userId = session.user?.id ?? null
  if (profileRequests.has(userId)) return profileRequests.get(userId)

  const request = apiRequest('/api/profile', { authenticated: true })
    .then(response => {
      if (response?.success !== true || !('data' in response)) {
        throw new Error('Invalid response from the Laravel profile API.')
      }
      if (session.user?.id === userId) session.profile = response.data
      return response.data
    })
  profileRequests.set(userId, request)
  request.then(
    () => { if (profileRequests.get(userId) === request) profileRequests.delete(userId) },
    () => { if (profileRequests.get(userId) === request) profileRequests.delete(userId) }
  )
  return request
}

export async function updateProfile(values) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const response = await apiRequest('/api/profile', {
    method: 'PATCH',
    body: values,
    authenticated: true
  })
  if (response?.success !== true || !response.data) {
    throw new Error('The Laravel API could not update your profile.')
  }
  session.profile = response.data
  return session.profile
}
