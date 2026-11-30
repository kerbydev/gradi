export const destinations = [
  { key: 'home', label: 'Home', href: '#/dashboard', routes: ['/dashboard'], icon: 'home' },
  {
    key: 'plan', label: 'Plan', href: '#/gwa',
    routes: ['/gwa', '/gwa-calculator', '/grade-predictor', '/grade-calculator'], icon: 'plan'
  },
  {
    key: 'records', label: 'Records', href: '#/subjects',
    routes: ['/subjects', '/subjects/:id', '/semesters', '/assessments', '/import-records', '/history', '/analytics'],
    icon: 'records'
  },
  { key: 'explore', label: 'Explore', href: '#/honors', routes: ['/honors', '/scholarships'], icon: 'explore' },
  { key: 'settings', label: 'Settings', href: '#/settings', routes: ['/settings'], icon: 'settings' }
]

const tabs = {
  plan: [
    { label: 'GWA planning', href: '#/gwa', paths: ['/gwa', '/gwa-calculator'] },
    { label: 'Grade predictor', href: '#/grade-predictor', paths: ['/grade-predictor'] },
    { label: 'Grade calculator', href: '#/grade-calculator', paths: ['/grade-calculator'] }
  ],
  records: [
    { label: 'Subjects', href: '#/subjects', paths: ['/subjects', '/subjects/:id'] },
    { label: 'Semesters', href: '#/semesters', paths: ['/semesters'] },
    { label: 'Assessments', href: '#/assessments', paths: ['/assessments'] },
    { label: 'Import', href: '#/import-records', paths: ['/import-records'] },
    { label: 'History', href: '#/history', paths: ['/history'] },
    { label: 'Analytics', href: '#/analytics', paths: ['/analytics'] }
  ],
  explore: [
    { label: 'Latin honors', href: '#/honors', paths: ['/honors'] },
    { label: 'Scholarships', href: '#/scholarships', paths: ['/scholarships'] }
  ]
}

export function destinationForRoute(path) {
  if (!path) return null
  return destinations.find(destination => destination.routes.includes(path)) ?? null
}

export function tabsForDestination(key) {
  return tabs[key] ?? []
}
