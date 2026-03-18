'use client'

import { useEffect, useState } from 'react'
import { getCategories, getPaymentAccounts } from '@/lib/store'
import { Category, PaymentAccount } from '@/types'

const TYPE_LABEL: Record<string, string> = {
  cash: '현금',
  card: '카드',
  bank: '통장',
}

const TYPE_BG: Record<string, string> = {
  cash: 'bg-gray-100 text-gray-600',
  card: 'bg-purple-100 text-purple-600',
  bank: 'bg-blue-100 text-blue-600',
}

export default function SettingsPage() {
  const [categories, setCategories]       = useState<Category[]>([])
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([])

  useEffect(() => {
    setCategories(getCategories())
    setPaymentAccounts(getPaymentAccounts())
  }, [])

  const expense = categories.filter(c => c.type === 'expense')
  const income  = categories.filter(c => c.type === 'income')

  const cashAccounts = paymentAccounts.filter(a => a.type === 'cash')
  const bankAccounts = paymentAccounts.filter(a => a.type === 'bank')
  const cardAccounts = paymentAccounts.filter(a => a.type === 'card')

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-800">설정</h2>

      {/* 결제수단 */}
      <div>
        <p className="text-sm font-semibold text-gray-500 mb-2">결제수단 / 통장</p>
        <div className="bg-white rounded-xl border divide-y overflow-hidden">
          {[...cashAccounts, ...bankAccounts, ...cardAccounts].map(acc => (
            <div key={acc.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xl w-7 text-center">{acc.icon ?? '💳'}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">{acc.name}</p>
              </div>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${TYPE_BG[acc.type]}`}
              >
                {TYPE_LABEL[acc.type]}
              </span>
              <div
                className="w-3 h-3 rounded-full ring-1 ring-gray-200"
                style={{ backgroundColor: acc.color }}
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-1.5 ml-1">결제수단 편집은 추후 업데이트 예정입니다</p>
      </div>

      {/* 지출 카테고리 */}
      <div>
        <p className="text-sm font-semibold text-gray-500 mb-2">지출 카테고리</p>
        <div className="bg-white rounded-xl border divide-y overflow-hidden">
          {expense.map(cat => (
            <div key={cat.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xl">{cat.icon}</span>
              <span className="text-sm text-gray-800">{cat.name}</span>
              <div
                className="ml-auto w-3 h-3 rounded-full"
                style={{ backgroundColor: cat.color || '#6b7280' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* 수입 카테고리 */}
      <div>
        <p className="text-sm font-semibold text-gray-500 mb-2">수입 카테고리</p>
        <div className="bg-white rounded-xl border divide-y overflow-hidden">
          {income.map(cat => (
            <div key={cat.id} className="flex items-center gap-3 px-4 py-3">
              <span className="text-xl">{cat.icon}</span>
              <span className="text-sm text-gray-800">{cat.name}</span>
              <div
                className="ml-auto w-3 h-3 rounded-full"
                style={{ backgroundColor: cat.color || '#22c55e' }}
              />
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">카테고리 편집 기능은 추후 업데이트 예정입니다</p>
    </div>
  )
}
