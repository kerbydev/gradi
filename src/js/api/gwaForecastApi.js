import { apiRequest } from './http.js'

export async function forecastCumulativeGwa(futureSubjects) {
  const response = await apiRequest('/api/gwa/forecast', {
    method: 'POST',
    body: { future_subjects: futureSubjects },
    authenticated: true
  })
  if (
    response?.success !== true
    || !response.data?.current
    || !response.data?.projected
    || !('difference' in response.data)
  ) {
    throw new Error('The Laravel GWA forecast API returned an invalid response.')
  }
  return response.data
}
