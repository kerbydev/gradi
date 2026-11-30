import { apiRequest } from './http.js'

async function getProfileResponse(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel grading profiles API.')
  }
  return response.data
}

export async function listGradingProfiles() {
  const profiles = await getProfileResponse('/api/grading-profiles')
  if (!Array.isArray(profiles)) throw new Error('The Laravel grading profiles API returned an invalid list.')
  return profiles
}

export function getGradingProfile(id) {
  return getProfileResponse(`/api/grading-profiles/${encodeURIComponent(id)}`)
}

export async function setDefaultGradingProfile(id) {
  await getProfileResponse(`/api/grading-profiles/${encodeURIComponent(id)}/default`, { method: 'PUT' })
}

export async function getDefaultGradingProfile() {
  const profiles = await listGradingProfiles()
  return profiles.find(profile => profile.is_default) ?? null
}
