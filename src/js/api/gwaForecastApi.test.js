import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./http.js', () => ({ apiRequest: vi.fn() }))

import { apiRequest } from './http.js'
import { forecastCumulativeGwa } from './gwaForecastApi.js'

describe('forecastCumulativeGwa', () => {
  beforeEach(() => vi.resetAllMocks())

  it('posts future scenarios to Laravel with authentication', async () => {
    const futureSubjects = [{ units: 3, grade_value: 1.5, status: null }]
    const data = { current: { gwa: 2 }, projected: { gwa: 1.8 }, difference: -0.2 }
    apiRequest.mockResolvedValue({ success: true, data })

    await expect(forecastCumulativeGwa(futureSubjects)).resolves.toEqual(data)
    expect(apiRequest).toHaveBeenCalledWith('/api/gwa/forecast', {
      method: 'POST', body: { future_subjects: futureSubjects }, authenticated: true
    })
  })

  it('rejects an invalid forecast response and propagates API errors', async () => {
    apiRequest.mockResolvedValue({ success: true, data: {} })
    await expect(forecastCumulativeGwa([])).rejects.toThrow('invalid response')
    apiRequest.mockRejectedValue(new Error('API unavailable'))
    await expect(forecastCumulativeGwa([])).rejects.toThrow('API unavailable')
  })
})
