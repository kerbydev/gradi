import { apiRequest } from './http.js'

export async function saveFinalGrade(subjectId, values) {
  const response = await apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/final-grade`, {
    method: 'PUT',
    body: values,
    authenticated: true
  })
  if (response?.success !== true || !response.data) {
    throw new Error('Invalid response from the Laravel final grades API.')
  }
  return response.data
}
