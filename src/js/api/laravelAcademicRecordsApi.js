import { apiRequest } from './http.js'

export async function getLaravelAcademicRecords() {
  const response = await apiRequest('/api/academic-records', { authenticated: true })

  if (
    !response
    || response.success !== true
    || !response.data
    || !Array.isArray(response.data.semesters)
    || !Array.isArray(response.data.subjects)
  ) {
    throw new Error('The Gradi API returned an invalid academic records response.')
  }

  return response.data
}
