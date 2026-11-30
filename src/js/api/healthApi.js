import { apiRequest } from './http.js'

export function getApiHealth() {
  return apiRequest('/api/health')
}
