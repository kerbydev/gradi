import { loadAcademicRecords } from '../api/academicRecordsApi.js'
import { metricCard } from '../components/statCard.js'
import { classifyAssessments } from '../services/assessmentAnalytics.js'
import { computeSubjectGrade } from '../services/gradeCalculator.js'
import { computeGwa } from '../services/gwaCalculator.js'
import { sumSubjectUnits } from '../utils/academic.js'
import { dataErrorMessage } from '../utils/apiError.js'
import { h } from '../utils/dom.js'
import { formatDate, formatFinalGrade, formatGwa, formatPercent, formatUnits } from '../utils/format.js'

function token(name, fallback) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function collectActivity(subjects, semesterLabels) {
  const events = []
  for (const subject of subjects) {
    const semesterLabel = semesterLabels.get(subject.semester_id)
    const subjectLabel = `${subject.code} · ${subject.name}${semesterLabel ? ` · ${semesterLabel}` : ''}`
    if (subject.created_at) {
      events.push({
        date: subject.created_at,
        label: 'Subject added',
        detail: subjectLabel
      })
    }
    if (subject.final_grade?.updated_at) {
      events.push({
        date: subject.final_grade.updated_at,
        label: 'Final grade updated',
        detail: `${subjectLabel} · ${subject.final_grade.status || subject.final_grade.grade_value}`
      })
    }
    for (const assessment of subject.assessments ?? []) {
      const date = assessment.updated_at || assessment.created_at
      if (!date) continue
      events.push({
        date,
        label: assessment.is_completed ? 'Assessment completed' : 'Assessment updated',
        detail: `${subjectLabel} · ${assessment.name}`
      })
    }
  }
  return events
    .sort((left, right) => new Date(right.date).getTime() - new Date(left.date).getTime())
    .slice(0, 6)
}

function assessmentList(bucket) {
  const items = [
    ...bucket.overdue.map(assessment => ({ assessment, overdue: true })),
    ...bucket.upcoming.map(assessment => ({ assessment, overdue: false }))
  ]
  if (!items.length) {
    return h('p', { className: 'dashboard-empty-inline', text: 'Nothing due in the next 14 days.' })
  }
  const list = h('ul', { className: 'dashboard-assessment-list' })
  for (const { assessment, overdue } of items) {
    list.appendChild(h('li', { className: overdue ? 'dashboard-assessment dashboard-assessment--overdue' : 'dashboard-assessment' }, [
      h('div', {}, [
        h('strong', { text: assessment.name }),
        h('span', { className: 'text-muted', text: `${assessment.subjectCode} · ${assessment.subjectName}` })
      ]),
      h('span', { className: `badge${overdue ? ' badge--danger' : ''}`, text: `${overdue ? 'Overdue' : 'Upcoming'} · ${formatDate(assessment.due_date)}` })
    ]))
  }
  return list
}

function activityList(events) {
  if (!events.length) return null
  const list = h('ul', { className: 'dashboard-activity-list' })
  for (const event of events) {
    list.appendChild(h('li', {}, [
      h('div', {}, [h('strong', { text: event.label }), h('span', { className: 'text-muted', text: event.detail })]),
      h('time', { dateTime: event.date, text: formatDate(event.date, { hour: 'numeric', minute: '2-digit' }) })
    ]))
  }
  return list
}

function dashboardHeading(profile) {
  const name = profile?.full_name?.trim()
  return h('div', { className: 'page-heading' }, [
    h('div', {}, [
      h('p', { className: 'eyebrow', text: name ? `Welcome back, ${name}` : 'Your academic overview' }),
      h('h1', { text: 'Know where you stand' }),
      h('p', { text: 'Your cumulative grades, current semester, and next steps.' })
    ])
  ])
}

function gwaHero(gwa, subjects, decimals, targetGwa) {
  const totalUnits = sumSubjectUnits(subjects)
  const countedUnits = Math.min(gwa.totalUnitsCounted ?? 0, totalUnits)
  const value = gwa.gwa == null ? NaN : Number(gwa.gwa)
  const hasGwa = Number.isFinite(value)
  const hasTarget = Number.isFinite(targetGwa) && targetGwa >= 1 && targetGwa <= 5
  const targetProgress = hasTarget ? ((5 - targetGwa) / 4) * 100 : 0
  const currentProgress = hasGwa ? Math.max(0, Math.min(100, ((5 - value) / 4) * 100)) : 0
  const note = hasGwa
    ? hasTarget
      ? value <= targetGwa
        ? `Your GWA is ${formatGwa(targetGwa - value, decimals)} below your ${formatGwa(targetGwa, decimals)} target.`
        : `Your GWA is ${formatGwa(value - targetGwa, decimals)} above your ${formatGwa(targetGwa, decimals)} target.`
      : 'Based on eligible numeric final grades across your recorded semesters. No target GWA is configured.'
    : subjects.length
      ? 'Record eligible numeric final grades to calculate your cumulative standing.'
      : 'Add subjects and final grades to start tracking your cumulative standing.'

  const unitsSummary = countedUnits > 0
    ? h('div', { className: 'dashboard-gwa-hero__units' }, [
      h('span', { className: 'dashboard-gwa-hero__units-label', text: 'Units counted' }),
      h('strong', { className: 'dashboard-gwa-hero__units-value', text: formatUnits(countedUnits) }),
      h('p', { className: 'dashboard-gwa-hero__units-note', text: 'toward cumulative GWA' })
    ])
    : null

  return h('section', { className: 'dashboard-gwa-hero', ariaLabel: 'Cumulative academic standing' }, [
    h('div', { className: 'dashboard-gwa-hero__main' }, [
      h('div', { className: 'dashboard-gwa-hero__label' }, [h('span', { text: 'Cumulative GWA' })]),
      h('strong', { className: 'dashboard-gwa-hero__value', text: formatGwa(value, decimals) }),
      h('p', { className: 'dashboard-gwa-hero__note', text: note }),
      hasTarget && hasGwa
        ? h('div', {
          className: 'dashboard-target-meter',
          role: 'img',
          ariaLabel: `Cumulative GWA ${formatGwa(value, decimals)} against target ${formatGwa(targetGwa, decimals)}. Lower GWA is better.`
        }, [
          h('div', { className: 'dashboard-target-meter__track' }, [
            h('span', { className: 'dashboard-target-meter__fill', style: `width:${currentProgress}%` }),
            h('span', { className: 'dashboard-target-meter__target', style: `left:${targetProgress}%` })
          ]),
          h('div', { className: 'dashboard-target-meter__labels' }, [
            h('span', { text: '1.00 · best' }),
            h('span', { text: `Target ${formatGwa(targetGwa, decimals)}` }),
            h('span', { text: '5.00' })
          ])
        ])
        : null,
      !hasGwa && subjects.length
        ? h('a', { className: 'button button--primary dashboard-gwa-hero__action', href: '#/subjects', text: 'Add final grades' })
        : null
    ]),
    unitsSummary
  ])
}

function nextStepCard(hasSubjects) {
  return h('section', { className: 'dashboard-next-step' }, [
    h('p', { className: 'dashboard-next-step__eyebrow', text: 'Suggested next step' }),
    h('h2', { text: hasSubjects ? 'Explore a grade plan' : 'Add your first subject' }),
    h('p', {
      className: 'text-muted',
      text: hasSubjects
        ? 'See how possible grades could affect your academic standing.'
        : 'Start with a subject to organize grades and upcoming assessments.'
    }),
    h('a', {
      className: 'button button--primary',
      href: hasSubjects ? '#/gwa' : '#/subjects',
      text: hasSubjects ? 'Open grade planner' : 'Add a subject'
    })
  ])
}
async function renderDashboard(container) {
  let heading = dashboardHeading(null)
  container.replaceChildren(heading, h('div', { className: 'skeleton', ariaLabel: 'Loading dashboard' }))

  let records
  try {
    records = await loadAcademicRecords()
  } catch (error) {
    container.replaceChildren(heading, h('div', { className: 'empty-state' }, [
      h('strong', { text: 'Could not load your dashboard' }),
      h('p', { text: dataErrorMessage(error, 'Try again in a moment.') })
    ]))
    return
  }

  if (!records.semesters.length) {
    heading = dashboardHeading(records.profile)
    const onboarding = h('section', { className: 'dashboard-onboarding' }, [
      h('p', { className: 'eyebrow', text: 'Get started' }),
      h('h2', { text: 'Create your first semester' }),
      h('p', { className: 'text-muted', text: 'Add a semester to organize subjects, assessments, and grades.' }),
      h('a', { className: 'button button--primary', href: '#/semesters', text: 'Create semester' })
    ])
    container.replaceChildren(
      heading,
      h('div', { className: 'dashboard-content' }, [onboarding])
    )
    return
  }

  const activeSemester = records.semesters.find(item => item.id === records.profile?.active_semester_id)
    ?? records.semesters.find(item => item.status === 'active')
    ?? records.semesters[0]
  heading = dashboardHeading(records.profile)
  const subjects = records.semesterRecords.find(item => item.semester.id === activeSemester.id)?.subjects ?? []
  const semesterLabels = new Map(records.semesters.map(semester => [
    semester.id,
    `${semester.academic_year} · ${semester.term}`
  ]))
  const decimals = Number.isInteger(Number(records.profile?.gwa_decimals))
    ? Number(records.profile.gwa_decimals)
    : 2
  const gwa = computeGwa(subjects)
  const cumulativeGwa = records.standing ?? computeGwa(records.subjects)
  const targetValue = records.profile?.target_gwa == null ? NaN : Number(records.profile.target_gwa)
  const targetGwa = Number.isFinite(targetValue) && targetValue >= 1 && targetValue <= 5 ? targetValue : NaN
  const assessments = subjects.flatMap(subject =>
    (subject.assessments ?? []).map(assessment => ({
      ...assessment,
      subjectCode: subject.code,
      subjectName: subject.name
    }))
  )
  const bucket = classifyAssessments(assessments)
  const currentAverages = subjects.map(subject => ({
    subject,
    average: computeSubjectGrade(
      subject,
      subject.assessment_categories ?? [],
      subject.assessments ?? []
    ).currentAverage
  }))
  const completedAverages = currentAverages.filter(item => Number.isFinite(item.average))
  const hero = gwaHero(cumulativeGwa, records.subjects, decimals, targetGwa)
  const nextStep = nextStepCard(records.subjects.length > 0)
  const stats = subjects.length
    ? h('section', { className: 'dashboard-stats', ariaLabel: 'Semester statistics' }, [
      h('h2', { className: 'dashboard-stats__heading', text: 'At a glance' }),
      h('div', { className: 'dashboard-stats__grid' }, [
        metricCard('Subjects', String(subjects.length)),
        metricCard('Semester GWA', formatGwa(gwa.gwa, decimals), `${formatUnits(gwa.totalUnitsCounted)} units counted`),
        metricCard('Total units', formatUnits(sumSubjectUnits(subjects))),
        metricCard('Completed assessments', `${bucket.completed.length} / ${bucket.total}`),
        metricCard('Upcoming · 14 days', String(bucket.upcoming.length), `${bucket.overdue.length} overdue`)
      ])
    ])
    : null

  const overviewHeading = h('div', { className: 'section-heading' }, [
    h('h2', { text: 'Your subjects' }),
    subjects.length
      ? h('a', {
        className: 'button button--secondary dashboard-section-action',
        href: '#/subjects',
        text: 'View all'
      })
      : null
  ])
  const overview = h('section', { className: 'card dashboard-overview' }, [overviewHeading])
  if (!subjects.length) {
    overview.appendChild(h('div', { className: 'dashboard-empty-inline dashboard-empty-inline--subject' }, [
      h('div', {}, [
        h('strong', { text: 'No subjects in this semester yet' }),
        h('p', { className: 'text-muted', text: 'Add a subject to start tracking grades and assessments.' })
      ]),
      h('a', { className: 'button button--primary', href: '#/subjects', text: 'Add subject' })
    ]))
  } else {
    const list = h('div', { className: 'dashboard-subject-list' })
    for (const { subject, average } of currentAverages) {
      const currentAverage = Number.isFinite(average) ? formatPercent(average) : '—'
      const finalGrade = formatFinalGrade(subject.final_grade, '—')
      const scoreStatus = Number.isFinite(average) ? 'Scores available' : 'No scores'
      list.appendChild(h('a', { className: 'dashboard-subject', href: `#/subjects/${subject.id}` }, [
        h('span', { className: 'dashboard-subject__name' }, [
          h('strong', { text: subject.name }),
          h('span', { className: 'dashboard-subject__code', text: subject.code })
        ]),
        h('span', {}, [
          h('span', { className: 'dashboard-subject__label', text: 'Current average' }),
          h('strong', { text: currentAverage }),
          h('span', { className: `badge dashboard-subject__status${Number.isFinite(average) ? ' badge--success' : ''}`, text: scoreStatus })
        ]),
        h('span', {}, [h('span', { className: 'dashboard-subject__label', text: 'Final grade' }), h('strong', { text: finalGrade })]),
        h('span', { className: 'dashboard-subject__units' }, [
          h('span', { className: 'dashboard-subject__label', text: 'Units' }),
          h('strong', { text: formatUnits(Number(subject.units)) })
        ])
      ]))
    }
    overview.appendChild(list)
  }

  let performance = null
  let chart = null
  let canvas = null
  if (completedAverages.length) {
    performance = h('section', { className: 'card dashboard-chart-card' }, [
      h('h2', { text: 'Performance by subject' })
    ])
    const summary = completedAverages
      .map(({ subject, average }) => `${subject.code}: ${formatPercent(average)}`)
      .join(' · ')
    canvas = h('canvas', { role: 'img', ariaLabel: `Current subject averages. ${summary}` })
    performance.append(
      h('div', { className: 'chart-container' }, [canvas]),
      h('p', { className: 'chart-summary', text: `Current averages: ${summary}` })
    )
  }

  const assessmentSection = subjects.length
    ? h('section', { className: 'card dashboard-assessments' }, [
      h('div', { className: 'section-heading' }, [
        h('div', {}, [h('h2', { text: 'Upcoming assessments' }), h('p', { className: 'text-muted', text: 'Due soon and overdue items.' })]),
        h('a', { className: 'button button--secondary', href: '#/assessments', text: 'View all' })
      ]),
      assessmentList(bucket)
    ])
    : null
  const recentActivity = activityList(collectActivity(records.subjects, semesterLabels))
  const activitySection = recentActivity
    ? h('section', { className: 'card dashboard-activity' }, [
      h('h2', { text: 'Recent activity' }),
      recentActivity
    ])
    : null
  const lowerContent = [assessmentSection, activitySection].filter(Boolean)
  const lowerGrid = lowerContent.length
    ? h('div', {
      className: `dashboard-lower-grid${activitySection && assessmentSection ? '' : ' dashboard-lower-grid--single'}`
    }, lowerContent)
    : null
  const lead = h('div', { className: 'dashboard-lead-grid' }, [hero, nextStep])
  const sections = [lead, stats, overview, lowerGrid, performance].filter(Boolean)
  container.replaceChildren(heading, h('div', { className: 'dashboard-content' }, sections))
  if (canvas) {
    try {
      const { default: Chart } = await import('chart.js/auto')
      chart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: completedAverages.map(({ subject }) => subject.code),
          datasets: [{
            label: 'Current average (%)',
            data: completedAverages.map(({ average }) => average),
            backgroundColor: token('--accent', '#8BDBB1'),
            borderColor: token('--accent-hover', '#A2E8C4'),
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: token('--text-muted', '#9AA8B7') }, grid: { color: token('--border', '#283342') } },
            y: { beginAtZero: true, max: 100, ticks: { color: token('--text-muted', '#9AA8B7') }, grid: { color: token('--border', '#283342') } }
          }
        }
      })
    } catch {
      performance.appendChild(h('p', { className: 'field-error', text: 'The performance chart could not load. The text summary above is still available.' }))
    }
  }
  return () => chart?.destroy()
}

export async function render(container) {
  let revision = 0
  let disposed = false
  let cleanup = await renderDashboard(container)
  const refreshForSemester = async () => {
    const currentRevision = ++revision
    cleanup?.()
    cleanup = null
    const nextCleanup = await renderDashboard(container)
    if (disposed || currentRevision !== revision) nextCleanup?.()
    else cleanup = nextCleanup
  }
  window.addEventListener('semester:changed', refreshForSemester)
  return () => {
    disposed = true
    revision += 1
    window.removeEventListener('semester:changed', refreshForSemester)
    cleanup?.()
  }
}
