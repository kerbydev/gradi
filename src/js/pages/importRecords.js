import { h } from '../utils/dom.js'
import { getLaravelAcademicRecords } from '../api/laravelAcademicRecordsApi.js'
import { importAcademicRecords } from '../api/academicRecordsImportApi.js'
import { parseAcademicRecordsCsv, toAcademicRecordsImportRow } from '../services/academicRecordsCsv.js'
import { formatGrade, formatUnits } from '../utils/format.js'
import { dataErrorMessage } from '../utils/apiError.js'

const TEMPLATE = 'academic_year,term,start_date,end_date,code,name,units,grade_value,status\n2025-2026,1st,2025-08-01,,CS 101,Introduction to Computing,3,1.25,\n'

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv;charset=utf-8' }))
  const link = h('a', { href: url, download: 'gradi-academic-records-template.csv' })
  link.click()
  URL.revokeObjectURL(url)
}

function subjectKey(semesterId, code) {
  return `${semesterId}|${String(code).trim().toLocaleLowerCase()}`
}

export async function render(container) {
  const heading = h('div', { className: 'page-heading' }, [
    h('div', {}, [
      h('p', { className: 'eyebrow', text: 'Academic records' }),
      h('h1', { text: 'Import records' }),
      h('p', { text: 'Review a CSV before adding new semesters, subjects, and final grades.' })
    ])
  ])
  const instructions = h('section', { className: 'card import-instructions' }, [
    h('h2', { text: 'Use the Gradi CSV template' }),
    h('p', { className: 'text-muted', text: 'Use one subject per row. Terms are 1st, 2nd, or midyear. Numeric grades must follow the MSU-IIT grading scale; INC, IP, DR, and WDRW go in the status column.' }),
    h('p', { className: 'text-muted', text: 'Import creates new records only. Existing subject codes in the same semester are flagged as possible duplicates and skipped. This workflow uses the Gradi template and does not sign in to or scrape MyIIT.' }),
    h('div', { className: 'button-row' }, [
      h('button', { className: 'button button--secondary', type: 'button', text: 'Download CSV template' })
    ])
  ])
  instructions.querySelector('button').addEventListener('click', downloadTemplate)

  const fileInput = h('input', { id: 'academic-records-csv', type: 'file', accept: '.csv,text/csv', ariaLabel: 'Choose academic records CSV' })
  const fileForm = h('section', { className: 'card form import-file-form' }, [
    h('label', { for: 'academic-records-csv', text: 'CSV file (up to 2 MB)' }),
    fileInput
  ])
  const message = h('p', { className: 'field-error', role: 'status', ariaLive: 'polite' })
  const previewArea = h('section', { className: 'import-preview' })
  container.replaceChildren(heading, instructions, fileForm, message, previewArea)

  let reviewedRows = []
  let submitting = false

  function drawPreview() {
    if (!reviewedRows.length) {
      previewArea.replaceChildren()
      return
    }

    const eligible = reviewedRows.filter(row => !row.errors.length && !row.duplicate && !row.imported)
    const imported = reviewedRows.filter(row => row.imported).length
    const needsAttention = reviewedRows.filter(row => row.errors.length > 0 || row.duplicate).length
    const selected = reviewedRows.filter(row => row.selected).length
    const summary = h('div', { className: 'section-heading' }, [
      h('div', {}, [
        h('h2', { text: 'Review records' }),
        h('p', { className: 'text-muted', text: `${reviewedRows.length} row(s): ${eligible.length} ready, ${imported} imported, ${needsAttention} need attention.` })
      ]),
      h('span', { className: 'badge', text: `${selected} selected` })
    ])
    const table = h('table', { className: 'table import-table' })
    table.appendChild(h('thead', {}, [h('tr', {}, [
      h('th', { scope: 'col', text: 'Import' }),
      h('th', { scope: 'col', text: 'Row' }),
      h('th', { scope: 'col', text: 'Semester' }),
      h('th', { scope: 'col', text: 'Subject' }),
      h('th', { scope: 'col', text: 'Units' }),
      h('th', { scope: 'col', text: 'Final grade' }),
      h('th', { scope: 'col', text: 'Review' })
    ])]))
    const body = h('tbody')
    for (const row of reviewedRows) {
      const checkbox = h('input', {
        type: 'checkbox',
        checked: row.selected,
        disabled: submitting || row.errors.length > 0 || row.duplicate || row.imported,
        ariaLabel: `Import CSV row ${row.rowNumber}`
      })
      checkbox.addEventListener('change', () => {
        row.selected = checkbox.checked
        drawPreview()
      })
      const issue = row.imported
        ? 'Imported'
        : row.duplicate
        ? 'Possible duplicate. This subject code already exists in that semester.'
        : row.errors.join(' ')
      body.appendChild(h('tr', {}, [
        h('td', {}, [checkbox]),
        h('td', { text: String(row.rowNumber) }),
        h('td', {}, [
          h('strong', { text: `${row.academic_year} · ${row.term}` }),
          h('span', { className: 'import-subject-name', text: `${row.start_date}${row.end_date ? ` — ${row.end_date}` : ''}` })
        ]),
        h('td', {}, [h('strong', { text: row.code }), h('span', { className: 'import-subject-name', text: row.name })]),
        h('td', { text: Number.isFinite(row.units) ? formatUnits(row.units) : '—' }),
        h('td', { text: row.status || (Number.isFinite(row.grade_value) ? formatGrade(row.grade_value, 2) : '—') }),
        h('td', { className: row.imported || !issue ? 'badge--success' : 'import-row-issue', text: issue || 'Ready' })
      ]))
    }
    table.appendChild(body)

    const importButton = h('button', {
      className: 'button button--primary',
      type: 'button',
      text: submitting ? 'Importing…' : `Import ${selected} selected row(s)`,
      disabled: submitting || selected === 0
    })
    importButton.addEventListener('click', async () => {
      if (submitting) return
      submitting = true
      drawPreview()
      message.textContent = ''
      try {
        const pendingRows = reviewedRows.filter(row => row.selected)
        const result = await importAcademicRecords(pendingRows.map(toAcademicRecordsImportRow))
        const duplicates = new Set(result.duplicates.map(item => item.row))
        for (const row of pendingRows) {
          row.selected = false
          row.imported = !duplicates.has(row.rowNumber)
          row.duplicate = duplicates.has(row.rowNumber)
        }
        message.className = 'import-success'
        message.textContent = `Imported ${result.created_subjects} subject(s) and ${result.created_semesters} new semester(s). ${result.duplicates.length} duplicate row(s) were skipped.`
        if (result.created_semesters > 0) window.dispatchEvent(new CustomEvent('semesters:changed'))
      } catch (error) {
        message.className = 'field-error'
        message.textContent = dataErrorMessage(error, 'Could not import the selected rows.')
      } finally {
        submitting = false
        drawPreview()
      }
    })

    previewArea.replaceChildren(
      summary,
      h('div', { className: 'table-wrap' }, [table]),
      h('div', { className: 'button-row' }, [importButton])
    )
  }

  fileInput.addEventListener('change', async () => {
    message.className = 'field-error'
    message.textContent = ''
    previewArea.replaceChildren()
    const file = fileInput.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      message.textContent = 'Choose a CSV file smaller than 2 MB.'
      return
    }

    try {
      const rows = parseAcademicRecordsCsv(await file.text())
      if (rows.length > 500) throw new Error('A CSV can include up to 500 rows at a time.')
      const records = await getLaravelAcademicRecords()
      const existingKeys = new Set(records.subjects.map(subject => {
        const semester = records.semesters.find(item => item.id === subject.semester_id)
        return semester ? subjectKey(`${semester.academic_year}|${semester.term}`, subject.code) : null
      }).filter(Boolean))
      const previewKeys = new Set()
      reviewedRows = rows.map(row => {
        const semesterKey = `${row.academic_year}|${row.term}`
        const key = subjectKey(semesterKey, row.code)
        const duplicate = Boolean(row.code && (existingKeys.has(key) || previewKeys.has(key)))
        if (row.code) previewKeys.add(key)
        return { ...row, duplicate, imported: false, selected: row.errors.length === 0 && !duplicate }
      })
      drawPreview()
    } catch (error) {
      reviewedRows = []
      message.textContent = dataErrorMessage(error, 'Could not read this CSV file.')
    }
  })
}
