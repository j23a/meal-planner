'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, BookOpen, ShoppingCart } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/plan',     label: 'Plan',     icon: CalendarDays },
  { href: '/recipes',  label: 'Recipes',  icon: BookOpen },
  { href: '/grocery',  label: 'Grocery',  icon: ShoppingCart },
]

export default function BottomNav() {
  const pathname = usePathname()

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="max-w-lg mx-auto flex">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'text-blue-700'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.5 : 1.8}
                className={active ? 'text-blue-700' : 'text-gray-400'}
              />
              {label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
