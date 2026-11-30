import { apiRequest } from './http.js'
import { session } from '../state/session.js'

export async function clearGradiData() {
  const response = await apiRequest('/api/account-data/clear', {
    method: 'POST',
    authenticated: true
  })
  if (response?.success !== true) {
    throw new Error('The Laravel API could not clear your Gradi data.')
  }
  session.profile = null
  session.activeSemester = null
}
