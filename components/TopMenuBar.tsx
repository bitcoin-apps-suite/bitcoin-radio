'use client'

import { useState, useRef, useEffect } from 'react'
import { STATIONS } from '@/lib/stations'
import './TopMenuBar.css'

interface DropdownItem {
  label?: string
  action?: () => void
  href?: string
  divider?: boolean
  shortcut?: string
  external?: boolean
}

interface DropdownMenu {
  label: string
  items: DropdownItem[]
}

/** The menu bar drives the player through window events; components/radio/Radio.tsx listens. */
const station = (id: string) => () => window.dispatchEvent(new CustomEvent('bradio:station', { detail: id }))
const cmd = (c: string) => () => window.dispatchEvent(new CustomEvent('bradio:cmd', { detail: c }))

export default function TopMenuBar() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [showBAppsMenu, setShowBAppsMenu] = useState(false)
  const [showMobileMenu, setShowMobileMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const bitcoinApps = [
    { name: 'Bitcoin Calendar', color: '#d946ef', url: 'https://bitcoin-calendar.vercel.app' },
    { name: 'Bitcoin Code', color: '#06b6d4', url: 'https://bitcoin-code.vercel.app/' },
    { name: 'Bitcoin Drive', color: '#22c55e', url: 'https://bitcoin-drive.vercel.app' },
    { name: 'Bitcoin Email', color: '#06b6d4', url: 'https://bitcoin-email.vercel.app' },
    { name: 'Bitcoin Exchange', color: '#10b981', url: 'https://bitcoin-exchange.vercel.app' },
    { name: 'Bitcoin Jobs', color: '#6b7280', url: 'https://bitcoin-jobs.vercel.app/' },
    { name: 'Bitcoin Music', color: '#8b5cf6', url: 'https://bitcoin-music.vercel.app' },
    { name: 'Bitcoin Paint', color: '#a855f7', url: 'https://bitcoin-paint.vercel.app' },
    { name: 'Bitcoin Radio', color: '#65a30d', url: '#', current: true },
    { name: 'Bitcoin Search', color: '#6b7280', url: 'https://bitcoin-search.vercel.app' },
    { name: 'Bitcoin Spreadsheets', color: '#3b82f6', url: 'https://bitcoin-spreadsheet.vercel.app' },
    { name: 'Bitcoin Video', color: '#ef4444', url: 'https://bitcoin-video-nine.vercel.app' },
    { name: 'Bitcoin Writer', color: '#ff9500', url: 'https://bitcoin-writer.vercel.app' },
    { name: 'bWalletX', color: '#f59e0b', url: 'https://bwalletx.com' },
  ]

  const menus: DropdownMenu[] = [
    {
      label: 'Bitcoin Radio',
      items: [
        { label: 'Home', shortcut: '⌘⇧H', action: () => window.location.assign('/') },
        { divider: true },
        {
          label: 'About bRadio',
          action: () =>
            alert(
              'bRadio\n\nThe b0ase label on air. Stations are brands: each one streams its own tracks, and goes ON AIR when a host opens a Space in its bChatX room.\n\n© 2026 The Bitcoin Corporation LTD',
            ),
        },
        { divider: true },
        { label: 'Open in bWalletX', href: 'https://bwalletx.com', external: true },
      ],
    },
    {
      label: 'Stations',
      items: STATIONS.map((s, i) => ({ label: `${s.wordmark}${s.adult ? '  (18+)' : ''}`, shortcut: String(i + 1), action: station(s.id) })),
    },
    {
      label: 'Playback',
      items: [
        { label: 'Play / Pause', shortcut: 'Space', action: cmd('toggle') },
        { label: 'Next track', shortcut: '→', action: cmd('next') },
        { label: 'Previous track', shortcut: '←', action: cmd('prev') },
        { divider: true },
        { label: 'Mute', shortcut: 'M', action: cmd('mute') },
        { divider: true },
        { label: 'Lock 18+ stations', action: cmd('lock18') },
      ],
    },
    {
      label: 'View',
      items: [
        { label: 'Enter Full Screen', shortcut: '⌃⌘F', action: () => void document.documentElement.requestFullscreen?.() },
        { divider: true },
        { label: 'Stations', action: () => window.location.assign('#stations') },
        { label: 'Stage', action: () => window.location.assign('#live') },
        { label: 'Programme', action: () => window.location.assign('#schedule') },
      ],
    },
    {
      label: 'Help',
      items: [
        {
          label: 'Keyboard shortcuts',
          shortcut: '⌘?',
          action: () => alert('Space  play / pause\n→ or N  next track\n← or P  previous track\n↑ / ↓  volume\nM  mute\n1–7  station'),
        },
        { divider: true },
        { label: 'Go live from bChatX', href: 'https://www.bchatx.com', external: true },
        { label: 'Source on GitHub', href: 'https://github.com/bitcoin-apps-suite/bitcoin-radio', external: true },
        { label: 'Report an issue', href: 'https://github.com/bitcoin-apps-suite/bitcoin-radio/issues', external: true },
      ],
    },
  ]

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null)
        setShowBAppsMenu(false)
        setShowMobileMenu(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveMenu(null)
        setShowBAppsMenu(false)
        setShowMobileMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div ref={menuRef} className="bitcoin-radio-taskbar">
      <button
        className="bapps-menu-btn"
        onClick={() => {
          setShowBAppsMenu(!showBAppsMenu)
          setActiveMenu(null)
        }}
        title="Bitcoin Apps"
      >
        <span className="bitcoin-logo">B</span>
      </button>

      {showBAppsMenu && (
        <div className="bapps-menu-dropdown">
          <div className="bapps-menu-header">Bitcoin Apps Suite</div>
          {bitcoinApps.map((app) => (
            <div
              key={app.name}
              className={`bapps-menu-item ${app.current ? 'current' : ''}`}
              onClick={() => {
                if (!app.current && app.url !== '#') window.location.assign(app.url)
                setShowBAppsMenu(false)
              }}
            >
              <span className="bapps-menu-icon" style={{ color: app.color }}>
                ₿
              </span>
              <span className="bapps-menu-name">{app.name}</span>
              {app.current && <span className="bapps-menu-badge">Current</span>}
            </div>
          ))}
        </div>
      )}

      <div className="taskbar-logo" onDoubleClick={() => window.location.assign('/')} title="Double-click to go home">
        <span className="bitcoin-symbol">₿</span>
      </div>

      <button className="mobile-title" onClick={() => window.location.assign('/')} title="Bitcoin Radio - Tap to go home">
        <span className="bitcoin-symbol">₿</span>
        <span>Bitcoin Radio</span>
      </button>

      <div className="taskbar-menus">
        {menus.map((menu) => (
          <div key={menu.label} className="menu-container">
            <button
              className={`menu-button ${activeMenu === menu.label ? 'active' : ''}`}
              onClick={() => setActiveMenu(activeMenu === menu.label ? null : menu.label)}
              onMouseEnter={() => activeMenu && setActiveMenu(menu.label)}
            >
              {menu.label}
            </button>
            {activeMenu === menu.label && (
              <div className="dropdown-menu">
                {menu.items.map((item, index) =>
                  item.divider ? (
                    <div key={index} className="menu-divider" />
                  ) : item.href ? (
                    <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="menu-item" onClick={() => setActiveMenu(null)}>
                      <span className="menu-item-content">
                        <span className="menu-label">{item.label}</span>
                      </span>
                      {item.shortcut && <span className="menu-shortcut">{item.shortcut}</span>}
                    </a>
                  ) : (
                    <button
                      key={index}
                      className="menu-item"
                      onClick={() => {
                        item.action?.()
                        setActiveMenu(null)
                      }}
                    >
                      <span className="menu-item-content">
                        <span className="menu-label">{item.label}</span>
                      </span>
                      {item.shortcut && <span className="menu-shortcut">{item.shortcut}</span>}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="taskbar-status">
        <span className="status-text">On air</span>
        <span className="status-indicator connected">●</span>
        <a href="https://x.com/b0ase" target="_blank" rel="noopener noreferrer" className="twitter-link" aria-label="Follow on X">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>
      </div>

      <button className="mobile-menu-button" onClick={() => setShowMobileMenu(!showMobileMenu)} aria-label="Toggle menu">
        {showMobileMenu ? '✕' : '☰'}
      </button>

      {showMobileMenu && (
        <div className="mobile-menu-overlay">
          <div className="mobile-menu-content">
            {menus.map((menu) => (
              <div key={menu.label} className="mobile-menu-section">
                <div className="mobile-menu-header">{menu.label}</div>
                <div style={{ padding: '8px' }}>
                  {menu.items.map((item, index) =>
                    item.divider ? (
                      <div key={index} style={{ height: '1px', background: 'rgba(255, 255, 255, 0.1)', margin: '8px 0' }} />
                    ) : item.href ? (
                      <a key={index} href={item.href} target="_blank" rel="noopener noreferrer" className="mobile-menu-item" onClick={() => setShowMobileMenu(false)}>
                        {item.label}
                      </a>
                    ) : (
                      <button
                        key={index}
                        className="mobile-menu-item"
                        onClick={() => {
                          item.action?.()
                          setShowMobileMenu(false)
                        }}
                      >
                        {item.label}
                      </button>
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
