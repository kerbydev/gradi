import { session } from '../state/session.js'
import { apiRequest } from './http.js'
import { getProfile } from './profileApi.js'

async function sendSemesterRequest(path, options = {}) {
  const response = await apiRequest(path, { ...options, authenticated: true })
  if (response?.success !== true || !('data' in response)) {
    throw new Error('Invalid response from the Laravel semesters API.')
  }
  return response.data
}

export async function listSemesters() {
  const semesters = await sendSemesterRequest('/api/semesters')
  if (!Array.isArray(semesters)) {
    throw new Error('The Laravel semesters API returned an invalid list.')
  }
  return semesters
}

export async function getSemesterContext() {
  const [semesters, profile] = await Promise.all([listSemesters(), getProfile()])
  const selected = semesters.find(item => item.id === profile?.active_semester_id)
    ?? semesters.find(item => item.status === 'active')
    ?? semesters[0]
    ?? null
  session.activeSemester = selected
  return { semesters, selected }
}

export async function createSemester(values) {
  const semester = await sendSemesterRequest('/api/semesters', { method: 'POST', body: values })
  if ((values.status || 'archived') === 'active') {
    session.activeSemester = semester
    session.profile = { ...(session.profile ?? {}), active_semester_id: semester.id }
  }
  return semester
}

export async function updateSemester(id, values) {
  const semester = await sendSemesterRequest(`/api/semesters/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: values
  })
  if (values.status === 'active') {
    session.activeSemester = semester
    session.profile = { ...(session.profile ?? {}), active_semester_id: semester.id }
  } else if (values.status === 'archived' && session.profile?.active_semester_id === id) {
    session.activeSemester = null
    session.profile = { ...session.profile, active_semester_id: null }
  }
  return semester
}

export async function setActiveSemester(id) {
  const semester = await sendSemesterRequest(`/api/semesters/${encodeURIComponent(id)}/active`, {
    method: 'PUT'
  })
  if (!semester) throw new Error('Could not set the active semester.')
  session.activeSemester = semester
  session.profile = { ...(session.profile ?? {}), active_semester_id: semester.id }
  return semester
}

export async function archiveSemester(id) {
  return updateSemester(id, { status: 'archived' })
}

export async function deleteSemester(id) {
  await sendSemesterRequest(`/api/semesters/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (session.activeSemester?.id === id) session.activeSemester = null
  if (session.profile?.active_semester_id === id) session.profile = { ...session.profile, active_semester_id: null }
}
