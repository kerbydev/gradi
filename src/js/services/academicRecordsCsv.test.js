import { describe, expect, it } from 'vitest'
import { parseAcademicRecordsCsv, toAcademicRecordsImportRow } from './academicRecordsCsv.js'

const headers = 'academic_year,term,start_date,end_date,code,name,units,grade_value,status'

describe('academicRecordsCsv', () => {
  it('parses quoted commas and normalizes numeric grades and incomplete statuses', () => {
    const rows = parseAcademicRecordsCsv(`${headers}\n2025-2026,1st,2025-08-01,,CS 101,"Programming, Basics",3,1.25,\n2025-2026,1st,2025-08-01,,MATH 1,Calculus,3,,INC`)

    expect(rows).toMatchObject([
      { rowNumber: 2, name: 'Programming, Basics', units: 3, grade_value: 1.25, status: null, errors: [] },
      { rowNumber: 3, code: 'MATH 1', grade_value: null, status: 'INC', errors: [] }
    ])
    expect(toAcademicRecordsImportRow(rows[0])).not.toHaveProperty('rowNumber')
  })

  it('reports invalid fields for preview instead of dropping rows', () => {
    const [row] = parseAcademicRecordsCsv(`${headers}\nwrong,fall,2025-02-30,,CS 101,,0,2.3,INC`)

    expect(row.errors).toHaveLength(7)
  })

  it('flags academic years whose second year is not consecutive', () => {
    const [record] = parseAcademicRecordsCsv(`${headers}\n2025-2027,1st,2025-08-01,,CS101,Programming,3,,INC`)

    expect(record.errors).toContain('The second year must be one year after the first.')
  })

  it('flags inconsistent dates for rows in the same semester', () => {
    const rows = parseAcademicRecordsCsv(`${headers}\n2025-2026,1st,2025-08-01,,CS101,Computing,3,1.5,\n2025-2026,1st,2025-08-02,,CS102,Programming,3,1.75,`)

    expect(rows[0].errors).toEqual([])
    expect(rows[1].errors).toContain('All rows for the same semester must use the same start and end dates.')
  })

  it('rejects missing required columns and malformed quoted fields', () => {
    expect(() => parseAcademicRecordsCsv('code,name\nCS101,Programming')).toThrow('missing required columns')
    expect(() => parseAcademicRecordsCsv(`${headers}\n2025-2026,1st,2025-08-01,,CS101,"bad name,3,1.5,`))
      .toThrow('unclosed quoted field')
  })
})
