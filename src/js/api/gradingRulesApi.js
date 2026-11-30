import { apiRequest } from './http.js'

async function sendRuleRequest(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel grading rules API.')
  }
  return response.data
}

export function createGradingRule(values) {
  return sendRuleRequest('/api/grading-rules', { method: 'POST', body: values })
}

export function updateGradingRule(id, values) {
  return sendRuleRequest(`/api/grading-rules/${encodeURIComponent(id)}`, {
    method: 'PATCH', body: values
  })
}

export async function deleteGradingRule(id) {
  await sendRuleRequest(`/api/grading-rules/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
