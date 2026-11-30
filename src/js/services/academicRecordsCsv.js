import { validateAcademicYear } from '../utils/validate.js'

const REQUIRED_COLUMNS = [
  'academic_year', 'term', 'start_date', 'end_date', 'code', 'name', 'units', 'grade_value', 'status'
]
const VALID_GRADES = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 4, 5]
const VALID_STATUSES = ['INC', 'IP', 'DR', 'WDRW']

function splitCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
    } else if (character === '"' && field === '') {
      quoted = true
    } else if (character === ',') {
      row.push(field)
      field = ''
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(field)
      if (row.some(value => value.trim() !== '')) rows.push(row)
      row = []
      field = ''
    } else {
      field += character
    }
  }

  if (quoted) throw new Error('The CSV contains an unclosed quoted field.')
  row.push(field)
  if (row.some(value => value.trim() !== '')) rows.push(row)
  return rows
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function parseAcademicRecordsCsv(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Choose a CSV file with academic records.')
  const rows = splitCsv(text.replace(/^\uFEFF/, ''))
  if (rows.length < 2) throw new Error('The CSV needs a header row and at least one record.')

  const headers = rows[0].map(value => value.trim().toLowerCase())
  if (new Set(headers).size !== headers.length) throw new Error('The CSV contains duplicate column names.')
  const missing = REQUIRED_COLUMNS.filter(column => !headers.includes(column))
  if (missing.length) throw new Error(`CSV is missing required columns: ${missing.join(', ')}.`)

  const records = rows.slice(1).map((cells, index) => {
    const values = Object.fromEntries(headers.map((header, column) => [header, (cells[column] ?? '').trim()]))
    const record = {
      rowNumber: index + 2,
      academic_year: values.academic_year,
      term: values.term.toLowerCase(),
      start_date: values.start_date,
      end_date: values.end_date || null,
      code: values.code,
      name: values.name,
      units: Number(values.units),
      grade_value: values.grade_value === '' ? null : Number(values.grade_value),
      status: values.status ? values.status.toUpperCase() : null,
      errors: []
    }

    const academicYearError = validateAcademicYear(record.academic_year)
    if (academicYearError) record.errors.push(academicYearError)
    if (!['1st', '2nd', 'midyear'].includes(record.term)) record.errors.push('Term must be 1st, 2nd, or midyear.')
    if (!validDate(record.start_date)) record.errors.push('Start date must use YYYY-MM-DD.')
    if (record.end_date && (!validDate(record.end_date) || record.end_date < record.start_date)) {
      record.errors.push('End date must be a valid date on or after the start date.')
    }
    if (!record.code) record.errors.push('Subject code is required.')
    if (!record.name) record.errors.push('Subject name is required.')
    if (!Number.isFinite(record.units) || record.units <= 0 || record.units > 12) record.errors.push('Units must be greater than 0 and no more than 12.')
    if (record.grade_value !== null && !VALID_GRADES.includes(record.grade_value)) record.errors.push('Grade must use a supported MSU-IIT numeric grade.')
    if (record.status !== null && !VALID_STATUSES.includes(record.status)) record.errors.push('Status must be INC, IP, DR, or WDRW.')
    if (record.grade_value !== null && record.status !== null) record.errors.push('Enter a grade or a status, not both.')
    if (cells.length !== headers.length) record.errors.push('This row has a different number of fields than the header.')

    return record
  })

  const semesterDates = new Map()
  for (const record of records) {
    const key = `${record.academic_year}|${record.term}`
    const dates = `${record.start_date}|${record.end_date ?? ''}`
    const previousDates = semesterDates.get(key)
    if (previousDates && previousDates !== dates) {
      record.errors.push('All rows for the same semester must use the same start and end dates.')
    } else {
      semesterDates.set(key, dates)
    }
  }

  return records
}

export function toAcademicRecordsImportRow(record) {
  return {
    row_number: record.rowNumber,
    academic_year: record.academic_year,
    term: record.term,
    start_date: record.start_date,
    end_date: record.end_date,
    code: record.code,
    name: record.name,
    units: record.units,
    grade_value: record.grade_value,
    status: record.status
  }
}
