import { describe, expect, it } from 'vitest'
import { routeTable } from './routes.js'
import { destinationForRoute, destinations, tabsForDestination } from './navigation.js'

describe('primary navigation', () => {
  it('provides the five design destinations with working route links', () => {
    expect(destinations.map(({ label }) => label)).toEqual(['Home', 'Plan', 'Records', 'Explore', 'Settings'])

    for (const destination of destinations) {
      const linkedPath = destination.href.replace(/^#/, '')
      expect(routeTable.some(route => route.path === linkedPath)).toBe(true)
    }
  })

  it('assigns every protected route to one of the five destinations', () => {
    for (const route of routeTable.filter(item => item.requiresAuth)) {
      expect(destinationForRoute(route.path), route.path).not.toBeNull()
    }
    expect(destinationForRoute('/login')).toBeNull()
    expect(destinationForRoute('/demo')).toBeNull()
  })

  it('shows section tabs for planning, records, and exploration pages', () => {
    expect(tabsForDestination('plan').length).toBeGreaterThan(1)
    expect(tabsForDestination('records').map(({ href }) => href)).toContain('#/analytics')
    expect(tabsForDestination('explore').map(({ href }) => href)).toEqual(['#/honors', '#/scholarships'])
    expect(tabsForDestination('settings')).toEqual([])
  })
})
