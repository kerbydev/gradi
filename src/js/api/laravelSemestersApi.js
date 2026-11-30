import { apiRequest } from './http.js'
import { getProfile } from './profileApi.js'
import { session } from '../state/session.js'

let semesterContextCache = null
let semesterContextUserId = null

export async function listSemestersFromLaravel() {
  const response = await apiRequest('/api/semesters', {
    authenticated: true
  })

  if (!response?.success || !Array.isArray(response.data)) {
    throw new Error('Invalid response from the Laravel semesters API.')
  }

  return response.data
}

export async function getSemesterContextFromLaravel({ force = false } = {}) {
  const userId = session.user?.id ?? null
  if (!force && semesterContextCache && semesterContextUserId === userId) {
    const selected = chooseSemester(semesterContextCache.semesters, session.profile)
    session.activeSemester = selected
    return { semesters: semesterContextCache.semesters, selected }
  }

  const [semesters, profile] = await Promise.all([
    listSemestersFromLaravel(),
    getProfile()
  ])

  const selected = chooseSemester(semesters, profile)

  session.activeSemester = selected
  semesterContextCache = { semesters }
  semesterContextUserId = userId

  return { semesters, selected }
}

function chooseSemester(semesters, profile) {
  return semesters.find(
    item => item.id === profile?.active_semester_id
  )
    ?? semesters.find(item => item.status === 'active')
    ?? semesters[0]
    ?? null
}
