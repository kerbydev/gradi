import { getHonorsEligibility } from '../api/eligibilityApi.js'
import { h } from '../utils/dom.js'
import { dataErrorMessage } from '../utils/apiError.js'
import { formatGwa, formatUnits } from '../utils/format.js'

export async function render(container) {
  const heading = h('div', { className: 'page-heading' }, [
    h('div', {}, [
      h('p', { className: 'eyebrow', text: 'Academic opportunities' }),
      h('h1', { text: 'Latin honors checker' }),
      h('p', { text: 'Review your recorded standing and the published policy information.' })
    ])
  ])
  container.replaceChildren(heading, h('div', { className: 'skeleton', ariaLabel: 'Loading honors information' }))

  try {
    const result = await getHonorsEligibility()
    const standing = result.standing
    const policy = result.known_policy
    const missing = h('ul', { className: 'policy-requirements' }, result.missing_requirements.map(item => h('li', { text: item })))
    const source = h('a', {
      href: policy.source_url,
      target: '_blank',
      rel: 'noopener noreferrer',
      text: 'Read the MSU-IIT Board announcement'
    })
    const content = h('div', { className: 'eligibility-page' }, [
      h('section', { className: 'card eligibility-status' }, [
        h('span', { className: 'badge badge--warning', text: 'Insufficient information for an eligibility result' }),
        h('p', { text: result.is_official_determination ? 'Official determination' : 'This is an academic planning aid, not an official university determination.' }),
        h('div', { className: 'stats-grid' }, [
          h('article', { className: 'stat-card' }, [h('span', { className: 'stat-card__label', text: 'Recorded cumulative GWA' }), h('strong', { className: 'stat-card__value', text: formatGwa(standing.gwa, 2) })]),
          h('article', { className: 'stat-card' }, [h('span', { className: 'stat-card__label', text: 'Units counted' }), h('strong', { className: 'stat-card__value', text: formatUnits(standing.total_units_counted) })]),
          h('article', { className: 'stat-card' }, [h('span', { className: 'stat-card__label', text: 'Units not counted' }), h('strong', { className: 'stat-card__value', text: formatUnits(standing.total_units_uncounted) })])
        ])
      ]),
      h('section', { className: 'card' }, [
        h('h2', { text: 'What is publicly documented' }),
        h('p', { text: policy.summary }),
        h('p', {}, [source])
      ]),
      h('section', { className: 'card' }, [
        h('h2', { text: 'Information still needed' }),
        h('p', { className: 'text-muted', text: 'The official source does not provide the full student-level decision rules in a form Gradi can verify.' }),
        missing
      ])
    ])
    container.replaceChildren(heading, content)
  } catch (error) {
    container.replaceChildren(heading, h('div', { className: 'empty-state' }, [
      h('strong', { text: 'Could not load honors information' }),
      h('p', { text: dataErrorMessage(error, 'Try again in a moment.') })
    ]))
  }
}
