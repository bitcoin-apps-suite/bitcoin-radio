'use client'

import { Bitcoin, CalendarClock, Headphones, Radio, Tv } from 'lucide-react'
import Link from 'next/link'

interface TaskbarProps {
  currentPage?: string
}

export default function OSTaskbar({ currentPage }: TaskbarProps) {
  const pages = [
    { id: 'listen', name: 'Listen', icon: Headphones, href: '/' },
    { id: 'stations', name: 'Stations', icon: Radio, href: '#stations' },
    { id: 'live', name: 'Stage', icon: Tv, href: '#live' },
    { id: 'schedule', name: 'Programme', icon: CalendarClock, href: '#schedule' },
  ]

  return (
    <div className="flex fixed top-[22px] left-0 right-0 h-8 bg-gray-900/95 backdrop-blur-sm border-b border-gray-700 z-[99996] items-center justify-between px-4">
      <div className="flex items-center space-x-2">
        <span className="p-1 rounded">
          <Bitcoin className="w-4 h-4" style={{ color: 'var(--station)' }} />
        </span>

        <div className="border-l border-gray-600 h-4 mx-2" />

        <div className="flex space-x-1 overflow-x-auto no-scrollbar">
          {pages.map((page) => {
            const Icon = page.icon
            const isActive = currentPage === page.id
            return (
              <Link
                key={page.id}
                href={page.href}
                className={`px-3 py-1 rounded text-xs transition-colors flex items-center gap-1 ${
                  isActive ? 'text-black' : 'bg-gray-800 hover:bg-gray-700 text-white'
                }`}
                style={isActive ? { background: 'var(--station)', color: 'var(--station-ink)' } : undefined}
              >
                <Icon className="w-3 h-3" />
                {page.name}
              </Link>
            )
          })}
        </div>
      </div>

      <div className="hidden sm:block text-xs text-gray-400 whitespace-nowrap">Bitcoin Radio OS</div>
    </div>
  )
}
