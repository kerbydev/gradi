import { loadAcademicRecords } from '../api/academicRecordsApi.js'
import { computeCumulativeGwa, computeGwa } from '../services/gwaCalculator.js'
import { sumSubjectUnits } from '../utils/academic.js'
import { dataErrorMessage } from '../utils/apiError.js'
import { h } from '../utils/dom.js'
import { formatDate, formatFinalGrade, formatGwa, formatUnits } from '../utils/format.js'

function subjectList(subjects) {
  if (!subjects.length) {
    return h('p', { className: 'text-muted', text: 'No subjects in this semester.' })
  }
  const list = h('ul', { className: 'history-subject-list' })
  list.appendChild(h('li', { className: 'history-subject-list__header' }, [
    h('span', { text: 'Subject' }),
    h('span', { text: 'Units' }),
    h('span', { text: 'Final grade' }),
    h('span', { text: 'Source' })
  ]))
  for (const subject of subjects) {
    list.appendChild(h('li', {}, [
      h('span', { className: 'history-subject-list__name' }, [
        h('strong', { text: subject.code }),
        h('span', { text: subject.name })
      ]),
      h('span', { className: 'history-subject-fact', dataLabel: 'Units', text: formatUnits(Number(subject.units)) }),
      h('span', { className: 'history-subject-fact', dataLabel: 'Final grade', text: formatFinalGrade(subject.final_grade) }),
      h('span', { className: 'history-subject-fact text-muted', dataLabel: 'Source', text: subject.final_grade?.source === 'computed' ? 'Computed' : subject.final_grade ? 'Manual' : 'Not recorded' })
    ]))
  }
  return list
}

function semesterCard(record, decimals) {
  const { semester, subjects } = record
  const result = computeGwa(subjects)
  const startDate = semester.start_date ? formatDate(semester.start_date) : ''
  const endDate = semester.end_date ? formatDate(semester.end_date) : ''
  const dates = startDate && endDate
    ? `${startDate} – ${endDate}`
    : startDate || endDate
  const card = h('article', { className: 'card history-semester' })
  card.append(
    h('div', { className: 'history-semester__heading' }, [
      h('div', {}, [
        h('h3', { text: semester.term }),
        dates ? h('p', { className: 'text-muted', text: dates }) : null
      ]),
      h('span', {
        className: `badge${semester.status === 'active' ? ' badge--success' : ''}`,
        text: semester.status === 'active' ? 'Active' : 'Archived'
      })
    ]),
    h('div', { className: 'history-semester__stats' }, [
      historyMetric('Semester GWA', formatGwa(result.gwa, decimals)),
      historyMetric('Subjects', String(subjects.length)),
      historyMetric('Total units', formatUnits(sumSubjectUnits(subjects))),
      historyMetric('Counted units', formatUnits(result.totalUnitsCounted))
    ]),
    h('details', { className: 'history-semester__details' }, [
      h('summary', { text: `View subjects (${subjects.length})` }),
      subjectList(subjects)
    ])
  )
  return card
}

function historyMetric(label, value) {
  return h('span', {}, [
    h('strong', { text: label }),
    h('span', { text: value })
  ])
}

function excludedReason(subject) {
  if (subject.status) return `Status: ${subject.status}`
  if (subject.reason === 'excluded_by_setting') return 'Excluded by setting'
  if (subject.reason === 'invalid_units') return 'Invalid units'
  return 'No eligible numeric final grade'
}

function academicSummary(cumulative, records, decimals) {
  const excluded = cumulative.uncounted.length
    ? h('ul', { className: 'history-summary__excluded-list' }, cumulative.uncounted.map(subject =>
      h('li', {}, [
        h('strong', { text: subject.name }),
        h('span', { text: `${formatUnits(subject.units)} · ${excludedReason(subject)}` })
      ])
    ))
    : h('p', { className: 'text-muted', text: 'No subjects are excluded from GWA.' })

  return h('section', { className: 'history-summary', ariaLabel: 'Cumulative academic summary' }, [
    h('div', { className: 'history-summary__primary' }, [
      h('span', { className: 'history-summary__label', text: 'Cumulative GWA' }),
      h('strong', { className: 'history-summary__value', text: formatGwa(cumulative.gwa, decimals) }),
      h('span', { className: 'history-summary__note', text: 'Calculated across all semesters' })
    ]),
    h('div', { className: 'history-summary__support' }, [
      historyMetric('Semesters', String(records.semesters.length)),
      historyMetric('Counted units', formatUnits(cumulative.totalUnitsCounted)),
      historyMetric('Total units', formatUnits(sumSubjectUnits(records.subjects))),
      h('details', { className: 'history-summary__excluded' }, [
        h('summary', { text: `Not counted · ${formatUnits(cumulative.totalUnitsUncounted)}` }),
        excluded
      ])
    ])
  ])
}

function comparisonCard(record, decimals) {
  if (!record) {
    return h('article', { className: 'card history-comparison-card history-comparison-card--empty' }, [
      h('h3', { text: 'Choose a semester' }),
      h('p', { className: 'text-muted', text: 'Select two semesters to compare their subjects and GWA.' })
    ])
  }
  const { semester, subjects } = record
  const result = computeGwa(subjects)
  return h('article', { className: 'card history-comparison-card' }, [
    h('h3', { text: `${semester.academic_year} · ${semester.term}` }),
    h('div', { className: 'history-comparison-card__stats' }, [
      h('span', {}, [h('strong', { text: 'Semester GWA' }), h('span', { text: formatGwa(result.gwa, decimals) })]),
      h('span', {}, [h('strong', { text: 'Counted units' }), h('span', { text: formatUnits(result.totalUnitsCounted) })]),
      h('span', {}, [h('strong', { text: 'Total units' }), h('span', { text: formatUnits(sumSubjectUnits(subjects)) })])
    ]),
    subjectList(subjects)
  ])
}

export async function render(container) {
  const heading = h('div', { className: 'page-heading' }, [
    h('div', {}, [
      h('p', { className: 'eyebrow', text: 'Your academic journey' }),
      h('h1', { text: 'Academic History' }),
      h('p', { className: 'text-muted', text: 'Track your grades and academic progress across semesters.' })
    ])
  ])
  container.replaceChildren(heading, h('div', { className: 'skeleton', ariaLabel: 'Loading semester history' }))

  let records
  try {
    records = await loadAcademicRecords()
  } catch (error) {
    container.replaceChildren(heading, h('div', { className: 'empty-state' }, [
      h('strong', { text: 'Could not load semester history' }),
      h('p', { text: dataErrorMessage(error, 'Try again in a moment.') })
    ]))
    return
  }

  const decimals = Number.isInteger(Number(records.profile?.gwa_decimals))
    ? Number(records.profile.gwa_decimals)
    : 2
  const cumulative = computeCumulativeGwa(records.subjects)
  const historyList = h('section', { className: 'history-timeline' }, [
    h('div', { className: 'history-timeline__heading' }, [
      h('h2', { text: 'Semester history' })
    ])
  ])
  let comparison = null
  let comparisonButton
  let comparisonHint
  if (records.semesters.length >= 2) {
    comparison = h('section', {
      id: 'history-comparison',
      className: 'history-comparison',
      ariaLabel: 'Semester comparison',
      hidden: true
    })
    const selectors = h('div', { className: 'history-comparison__selectors' })
    const leftSelect = h('select', { ariaLabel: 'First semester to compare' })
    const rightSelect = h('select', { ariaLabel: 'Second semester to compare' })
    for (const semester of records.semesters) {
      const label = `${semester.academic_year} · ${semester.term}`
      leftSelect.appendChild(h('option', { value: semester.id, text: label }))
      rightSelect.appendChild(h('option', { value: semester.id, text: label }))
    }
    leftSelect.value = records.semesters[0].id
    rightSelect.value = records.semesters[1].id
    const comparisonCards = h('div', { className: 'history-comparison__cards' })
    comparison.append(
      h('p', { className: 'text-muted', text: 'Compare semester GWA, units, and subject grades.' }),
      selectors,
      comparisonCards
    )
    selectors.append(
      h('label', {}, [h('span', { text: 'First semester' }), leftSelect]),
      h('label', {}, [h('span', { text: 'Second semester' }), rightSelect])
    )

    function updateComparisonOptions() {
      for (const option of leftSelect.options) {
        option.disabled = option.value === rightSelect.value && option.value !== leftSelect.value
      }
      for (const option of rightSelect.options) {
        option.disabled = option.value === leftSelect.value && option.value !== rightSelect.value
      }
    }

    function drawComparison() {
      const left = records.semesterRecords.find(record => record.semester.id === leftSelect.value)
      const right = records.semesterRecords.find(record => record.semester.id === rightSelect.value)
      comparisonCards.replaceChildren(comparisonCard(left, decimals), comparisonCard(right, decimals))
    }

    let previousLeft = leftSelect.value
    let previousRight = rightSelect.value
    leftSelect.addEventListener('change', () => {
      if (leftSelect.value === rightSelect.value) leftSelect.value = previousLeft
      previousLeft = leftSelect.value
      updateComparisonOptions()
      drawComparison()
    })
    rightSelect.addEventListener('change', () => {
      if (rightSelect.value === leftSelect.value) rightSelect.value = previousRight
      previousRight = rightSelect.value
      updateComparisonOptions()
      drawComparison()
    })
    updateComparisonOptions()
    drawComparison()

    comparisonButton = h('button', {
      className: 'button button--secondary',
      type: 'button',
      ariaExpanded: 'false',
      ariaControls: 'history-comparison',
      text: 'Compare semesters'
    })
    comparisonButton.addEventListener('click', () => {
      const expanded = comparison.hidden
      comparison.hidden = !expanded
      comparisonButton.setAttribute('aria-expanded', String(expanded))
      comparisonButton.textContent = expanded ? 'Hide comparison' : 'Compare semesters'
    })
  } else {
    comparisonButton = h('button', {
      className: 'button button--secondary',
      type: 'button',
      disabled: true,
      text: 'Compare semesters'
    })
    comparisonHint = h('span', {
      className: 'history-compare-hint',
      text: records.semesters.length === 1
        ? 'Add another semester to compare.'
        : 'Add at least two semesters to compare.'
    })
  }

  const timelineHeading = historyList.querySelector('.history-timeline__heading')
  timelineHeading.append(
    h('div', { className: 'history-timeline__actions' }, [
      comparisonButton,
      comparisonHint
    ])
  )
  if (comparison) historyList.appendChild(comparison)

  if (!records.semesterRecords.length) {
    historyList.appendChild(h('div', { className: 'history-empty' }, [
      h('div', {}, [
        h('strong', { text: 'No academic records yet' }),
        h('p', { className: 'text-muted', text: 'Your semester grades will appear here once you start adding subjects and final grades.' })
      ]),
      h('a', { className: 'button button--primary', href: '#/semesters', text: 'Add semester' })
    ]))
  } else {
    const byYear = new Map()
    for (const record of records.semesterRecords) {
      const year = record.semester.academic_year || 'Academic year not set'
      if (!byYear.has(year)) byYear.set(year, [])
      byYear.get(year).push(record)
    }
    const years = h('div', { className: 'history-years' })
    for (const [year, yearRecords] of byYear) {
      years.appendChild(h('section', { className: 'history-year' }, [
        h('h3', { className: 'history-year__heading', text: year }),
        h('div', { className: 'history-semesters' }, yearRecords.map(record => semesterCard(record, decimals)))
      ]))
    }
    historyList.appendChild(years)
  }

  const content = []
  if (records.semesters.length) content.push(academicSummary(cumulative, records, decimals))
  content.push(historyList)
  container.replaceChildren(heading, h('div', { className: 'history-page' }, content))
}
