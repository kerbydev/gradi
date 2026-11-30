import { getScholarshipMatches, getScholarshipOpportunities } from '../api/eligibilityApi.js'
import { h } from '../utils/dom.js'
import { dataErrorMessage } from '../utils/apiError.js'

export async function render(container) {
  const heading = h('div', { className: 'page-heading' }, [
    h('div', {}, [
      h('p', { className: 'eyebrow', text: 'Academic opportunities' }),
      h('h1', { text: 'Scholarships' }),
      h('p', { text: 'Explore published opportunities and compare the academic details Gradi can verify.' })
    ])
  ])
  container.replaceChildren(heading, h('div', { className: 'skeleton', ariaLabel: 'Loading scholarships' }))

  try {
    const [opportunities, matches] = await Promise.all([
      getScholarshipOpportunities(),
      getScholarshipMatches()
    ])
    const matchesById = new Map(matches.map(match => [match.scholarship_id, match]))
    const cards = opportunities.map(opportunity => {
      const match = matchesById.get(opportunity.id)
      const screenText = match?.academic_screen === 'meets_published_academic_screen'
        ? 'Your recorded previous-semester GWA is within the published academic band.'
        : match?.academic_screen === 'does_not_meet_published_academic_screen'
          ? 'Your recorded previous-semester GWA is outside the published academic band.'
          : 'A previous-semester GWA is not available to compare with the published screen.'

      return h('article', { className: 'card scholarship-card' }, [
        h('div', { className: 'section-heading' }, [
          h('h2', { text: opportunity.name }),
          h('span', { className: 'badge badge--warning', text: 'Verify current requirements' })
        ]),
        h('p', { text: opportunity.summary }),
        h('p', { className: 'scholarship-screen', text: `Published academic screen: ${opportunity.published_academic_screen}` }),
        h('p', { className: 'text-muted', text: screenText }),
        h('ul', { className: 'policy-requirements' }, opportunity.additional_requirements.map(item => h('li', { text: item }))),
        h('div', { className: 'button-row' }, [
          h('a', { className: 'button button--secondary', href: opportunity.source_url, target: '_blank', rel: 'noopener noreferrer', text: 'Official OASG information' }),
          h('a', { className: 'button button--ghost', href: opportunity.policy_update_url, target: '_blank', rel: 'noopener noreferrer', text: 'Policy update' })
        ])
      ])
    })
    const content = opportunities.length
      ? h('div', { className: 'eligibility-page' }, cards)
      : h('div', { className: 'empty-state' }, [
        h('strong', { text: 'No verified opportunities are configured yet' }),
        h('p', { text: 'Check the MSU-IIT Office of Admissions, Scholarships and Grants for current programs.' })
      ])
    container.replaceChildren(heading, content)
  } catch (error) {
    container.replaceChildren(heading, h('div', { className: 'empty-state' }, [
      h('strong', { text: 'Could not load scholarship information' }),
      h('p', { text: dataErrorMessage(error, 'Try again in a moment.') })
    ]))
  }
}
