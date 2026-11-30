import { apiRequest } from './http.js'

export async function importAcademicRecords(rows) {
  const response = await apiRequest('/api/academic-records/import', {
    method: 'POST',
    body: { rows },
    authenticated: true
  })
  if (
    response?.success !== true
    || !response.data
    || !Number.isInteger(response.data.created_subjects)
    || !Array.isArray(response.data.duplicates)
  ) {
    throw new Error('The Laravel API returned an invalid academic records import response.')
  }
  return response.data
}
