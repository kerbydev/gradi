import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { ThemeProvider } from './state/ThemeContext'

try {
  const preference = window.localStorage.getItem('gradi-theme-preference')
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const theme = preference === 'light' || preference === 'dark'
    ? preference
    : systemDark ? 'dark' : 'light'
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
} catch {
  document.documentElement.dataset.theme = 'light'
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>,
)
