import { h } from '../utils/dom.js'
import { authErrorMessage, signOut } from '../auth/auth.js'
import { toast } from './notifications.js'
import { getSemesterContextFromLaravel } from '../api/laravelSemestersApi.js'
import { updateProfile } from '../api/profileApi.js'
import { session } from '../state/session.js'
import { destinations } from '../config/navigation.js'

const iconPaths = {
  home: ['M3 11l9-8 9 8', 'M5 10v10h14V10'],
  plan: ['M4 7h10', 'M18 7h2', 'M4 17h2', 'M10 17h10', 'M14 5v4h4V5z', 'M6 15v4h4v-4z'],
  records: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z', 'M5 17a3 3 0 0 1 3-3h11'],
  explore: ['M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.7 1.1-6.1L3.2 9.4l6.1-.8z'],
  settings: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', 'M12 3v2.5', 'M12 18.5V21', 'M3 12h2.5', 'M18.5 12H21'],
  account: ['M20 21a8 8 0 0 0-16 0', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8'],
  signOut: ['M10 17l5-5-5-5', 'M15 12H3', 'M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6']
}

function icon(name, className = 'sidebar__icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', className)
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.7')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  for (const data of iconPaths[name] ?? []) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', data)
    svg.appendChild(path)
  }
  return svg
}

function setAccountMenu(open, restoreFocus = false) {
  const button = document.querySelector('.sidebar__account-button')
  const menu = document.querySelector('.account-menu')
  if (!button || !menu) return
  menu.hidden = !open
  button.setAttribute('aria-expanded', String(open))
  if (open) menu.querySelector('a, button')?.focus()
  else if (restoreFocus) button.focus()
}

function installAccountMenuHandlers() {
  if (installAccountMenuHandlers.installed) return
  installAccountMenuHandlers.installed = true
  document.addEventListener('click', (event) => {
    const menu = document.querySelector('.account-menu')
    if (menu && !menu.hidden && !event.target.closest('.sidebar__account')) setAccountMenu(false)
  })
  document.addEventListener('keydown', (event) => {
    const menu = document.querySelector('.account-menu')
    if (event.key === 'Escape' && menu && !menu.hidden) setAccountMenu(false, true)
  })
}

export function closeAccountMenu() {
  setAccountMenu(false)
}

export function sidebar() {
  installAccountMenuHandlers()
  const nav = h('aside', { className: 'sidebar', ariaLabel: 'Primary navigation' })
  nav.id = 'primary-sidebar'

  const logo = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  logo.setAttribute('viewBox', '0 0 24 24')
  logo.setAttribute('width', '22')
  logo.setAttribute('height', '22')
  logo.setAttribute('fill', 'none')
  logo.setAttribute('stroke', 'currentColor')
  logo.setAttribute('stroke-width', '2')
  logo.setAttribute('stroke-linecap', 'round')
  logo.setAttribute('aria-hidden', 'true')
  const logoPath = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  logoPath.setAttribute('d', 'M19 7.5A8 8 0 1 0 20 12h-7m7 0v5m0-5h-5')
  logo.appendChild(logoPath)
  const brand = h('a', { className: 'sidebar__brand', href: '#/dashboard', ariaLabel: 'Gradi home' }, [
    h('span', { className: 'sidebar__brand-mark' }, [logo])
  ])

  const list = h('nav', { className: 'sidebar__nav', ariaLabel: 'Main destinations' })
  for (const destination of destinations) {
    list.appendChild(h('a', {
      className: 'sidebar__link',
      href: destination.href,
      'data-destination': destination.key
    }, [icon(destination.icon), h('span', { text: destination.label })]))
  }

  const name = h('strong')
  const email = h('span', { className: 'account-menu__email' })
  const avatar = h('span', { className: 'sidebar__avatar' })
  const signOutLabel = h('span', { text: 'Sign out' })
  const signOutButton = h('button', { className: 'button button--ghost account-menu__sign-out', type: 'button' }, [
    icon('signOut'), signOutLabel
  ])
  const settingsLink = h('a', { className: 'button button--secondary account-menu__settings', href: '#/settings' }, [
    icon('settings'), h('span', { text: 'Account settings' })
  ])
  const menu = h('div', { className: 'account-menu', id: 'account-menu', hidden: true }, [
    h('div', { className: 'account-menu__who' }, [name, email]),
    settingsLink,
    signOutButton
  ])
  const accountButton = h('button', {
    className: 'sidebar__link sidebar__account-button',
    type: 'button',
    'data-destination': 'account',
    ariaExpanded: 'false',
    ariaControls: 'account-menu',
    ariaLabel: 'Open account menu'
  }, [avatar, h('span', { text: 'Account' })])
  accountButton.addEventListener('click', () => setAccountMenu(menu.hidden))
  settingsLink.addEventListener('click', closeAccountMenu)
  const account = h('div', { className: 'sidebar__account' }, [accountButton, menu])

  nav.refreshAccountSummary = () => {
    const fullName = session.profile?.full_name?.trim()
    const userEmail = session.user?.email || ''
    name.textContent = fullName || userEmail || 'Your account'
    email.textContent = fullName && userEmail ? userEmail : 'Academic account'
    avatar.textContent = (fullName || userEmail || 'G').trim().charAt(0).toUpperCase()
  }

  let signingOut = false
  signOutButton.addEventListener('click', async () => {
    if (signingOut) return
    signingOut = true
    signOutButton.disabled = true
    signOutLabel.textContent = 'Signing out…'
    try {
      await signOut()
    } catch (error) {
      toast(authErrorMessage(error, 'logout'), 'error')
    } finally {
      signingOut = false
      signOutButton.disabled = false
      signOutLabel.textContent = 'Sign out'
    }
  })

  nav.refreshAccountSummary()
  nav.append(brand, list, account)
  return nav
}

export function topBar(title = 'Home') {
  const header = h('header', { className: 'top-bar' })
  const heading = h('strong', { className: 'top-bar__title', text: title })
  const select = h('select', { 'data-semester-switcher': '', ariaLabel: 'Selected semester', disabled: true })
  header.append(
    heading,
    h('label', { className: 'semester-switcher' }, [
      h('span', { className: 'visually-hidden', text: 'Semester' }),
      select
    ])
  )
  header.setTitle = (text) => { heading.textContent = text }

  let semesters = []
  select.addEventListener('change', async () => {
    const selected = semesters.find(item => item.id === select.value)
    if (!selected) return
    select.disabled = true
    try {
      session.profile = await updateProfile({ active_semester_id: selected.id })
      session.activeSemester = selected
      window.dispatchEvent(new CustomEvent('semester:changed', { detail: { semester: selected } }))
    } catch {
      toast('Could not save the selected semester.', 'error')
      select.value = session.activeSemester?.id || ''
    } finally {
      select.disabled = false
    }
  })

  header.refreshSemesterSwitcher = async () => {
    const previousId = session.activeSemester?.id
    try {
      const context = await getSemesterContextFromLaravel()
      semesters = context.semesters
      select.replaceChildren()
      if (!semesters.length) {
        select.appendChild(h('option', { value: '', text: 'No semesters yet' }))
        select.disabled = true
        return
      }
      for (const semester of semesters) {
        select.appendChild(h('option', {
          value: semester.id,
          text: `${semester.academic_year} · ${semester.term}${semester.status === 'active' ? ' · Active' : ' · Archived'}`
        }))
      }
      select.value = context.selected.id
      select.disabled = false
      if (previousId !== context.selected.id) {
        window.dispatchEvent(new CustomEvent('semester:changed', { detail: { semester: context.selected } }))
      }
    } catch {
      select.disabled = true
      toast('Could not load semesters.', 'error')
    }
  }
  window.addEventListener('semesters:changed', () => header.refreshSemesterSwitcher({ force: true }))
  return header
}
