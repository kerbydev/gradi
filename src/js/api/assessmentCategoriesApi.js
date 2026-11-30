import { apiRequest } from './http.js'

async function sendCategoryRequest(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel assessment categories API.')
  }
  return response.data
}

export function createAssessmentCategory(values) {
  return sendCategoryRequest('/api/assessment-categories', { method: 'POST', body: values })
}

export function updateAssessmentCategory(id, values) {
  return sendCategoryRequest(`/api/assessment-categories/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: values
  })
}

export async function deleteAssessmentCategory(id) {
  await sendCategoryRequest(`/api/assessment-categories/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
