'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Home, List, PlusCircle, Settings } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: '대시보드', exact: true },
  { href: '/personal', icon: Home, label: '홈', exact: true },
  { href: '/personal/transactions/new', icon: PlusCircle, label: '입력', exact: false },
  { href: '/personal/transactions', icon: List, label: '내역', exact: true },
  { href: '/personal/settings', icon: Settings, label: '설정', exact: true },
]

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* 헤더 */}
      <header className="bg-white border-b px-4 py-3 flex items-center gap-2 sticky top-0 z-10">
        <Link href="/dashboard" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
          <LayoutDashboard className="w-5 h-5" />
        </Link>
        <span className="text-gray-300">|</span>
        <h1 className="font-bold text-gray-900">개인 가계부</h1>
      </header>

      {/* 콘텐츠 */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 pb-24">
        {children}
      </main>

      {/* 하단 내비게이션 */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t">
        <div className="max-w-2xl mx-auto flex">
          {navItems.map(({ href, icon: Icon, label, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'flex-1 flex flex-col items-center py-3 text-xs gap-1 transition-colors',
                  active ? 'text-blue-600' : 'text-gray-400 hover:text-gray-600'
                )}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
