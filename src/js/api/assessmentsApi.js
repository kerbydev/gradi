import { apiRequest } from './http.js'

async function sendAssessmentRequest(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel assessments API.')
  }
  return response.data
}

export function createAssessment(values) {
  return sendAssessmentRequest('/api/assessments', { method: 'POST', body: values })
}

export function updateAssessment(id, values) {
  return sendAssessmentRequest(`/api/assessments/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: values
  })
}

export function upsertAssessment(values) {
  return values.id
    ? updateAssessment(values.id, values)
    : createAssessment(values)
}

export async function deleteAssessment(id) {
  await sendAssessmentRequest(`/api/assessments/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
