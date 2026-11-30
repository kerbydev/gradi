import { apiRequest } from './http.js'

async function getEligibilityData(path) {
  const response = await apiRequest(path, { authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('The Laravel eligibility API returned an invalid response.')
  }
  return response.data
}

export async function getHonorsEligibility() {
  const data = await getEligibilityData('/api/eligibility/honors')
  if (!data || !data.standing || !Array.isArray(data.missing_requirements)) {
    throw new Error('The Laravel honors API returned an invalid response.')
  }
  return data
}

export async function getScholarshipOpportunities() {
  const data = await getEligibilityData('/api/scholarships')
  if (!Array.isArray(data)) throw new Error('The Laravel scholarships API returned an invalid list.')
  return data
}

export async function getScholarshipMatches() {
  const data = await getEligibilityData('/api/scholarships/matches')
  if (!Array.isArray(data)) throw new Error('The Laravel scholarship matching API returned an invalid list.')
  return data
}
