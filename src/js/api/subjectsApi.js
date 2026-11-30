import { apiRequest } from './http.js'

async function sendSubjectRequest(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel subjects API.')
  }
  return response.data
}

export async function listSubjects(semesterId) {
  if (!semesterId) return []
  const query = new URLSearchParams({ semester_id: semesterId })
  const subjects = await sendSubjectRequest(`/api/subjects?${query}`)
  if (!Array.isArray(subjects)) {
    throw new Error('The Laravel subjects API returned an invalid list.')
  }
  return subjects
}

export async function getSubject(id) {
  return sendSubjectRequest(`/api/subjects/${encodeURIComponent(id)}`)
}

export async function createSubject(values) {
  return sendSubjectRequest('/api/subjects', { method: 'POST', body: values })
}

export async function updateSubject(id, values) {
  return sendSubjectRequest(`/api/subjects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: values
  })
}

export async function deleteSubject(id) {
  await sendSubjectRequest(`/api/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
