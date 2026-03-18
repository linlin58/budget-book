'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PlusCircle, Trash2 } from 'lucide-react'
import { getTransactions, deleteTransaction, getCategories, getPaymentAccounts } from '@/lib/store'
import { Category, Transaction, TransactionType, PaymentAccount } from '@/types'
import { Button } from '@/components/ui/button'

function formatKRW(amount: number) {
  return amount.toLocaleString('ko-KR') + '원'
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([])
  const [filterType, setFilterType] = useState<TransactionType | 'all'>('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterMonth, setFilterMonth] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  })

  useEffect(() => {
    setCategories(getCategories())
    setPaymentAccounts(getPaymentAccounts())
    load()
  }, [])

  function load() {
    setTransactions(getTransactions())
  }

  function handleDelete(id: string) {
    if (!confirm('이 거래를 삭제할까요?')) return
    deleteTransaction(id)
    load()
  }

  const filtered = transactions.filter(tx => {
    const txMonth = tx.date.slice(0, 7)
    if (filterMonth && txMonth !== filterMonth) return false
    if (filterType !== 'all' && tx.type !== filterType) return false
    if (filterCategory !== 'all' && tx.category !== filterCategory) return false
    return true
  })

  const grouped = filtered.reduce<Record<string, Transaction[]>>((acc, tx) => {
    const key = tx.date
    if (!acc[key]) acc[key] = []
    acc[key].push(tx)
    return acc
  }, {})
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  const totalIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="space-y-4">
      {/* 필터 */}
      <div className="space-y-2">
        <input
          type="month"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <div className="flex gap-2">
          {(['all', 'expense', 'income'] as const).map(t => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterType === t ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500'
              }`}
            >
              {t === 'all' ? '전체' : t === 'expense' ? '💸 지출' : '💰 수입'}
            </button>
          ))}
        </div>
        <select
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="all">전체 카테고리</option>
          {categories.map(c => (
            <option key={c.id} value={c.name}>{c.icon} {c.name}</option>
          ))}
        </select>
      </div>

      {/* 합계 */}
      <div className="flex gap-3 text-sm">
        <div className="flex-1 bg-blue-50 rounded-lg p-3 text-center">
          <p className="text-blue-400 text-xs">수입</p>
          <p className="font-bold text-blue-700">{formatKRW(totalIncome)}</p>
        </div>
        <div className="flex-1 bg-red-50 rounded-lg p-3 text-center">
          <p className="text-red-400 text-xs">지출</p>
          <p className="font-bold text-red-700">{formatKRW(totalExpense)}</p>
        </div>
      </div>

      {/* 거래 목록 */}
      {sortedDates.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-sm">거래 내역이 없습니다</p>
          <Link href="/personal/transactions/new">
            <Button className="mt-4 bg-blue-600 hover:bg-blue-700 gap-2" size="sm">
              <PlusCircle className="w-4 h-4" /> 첫 거래 입력
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedDates.map(date => (
            <div key={date}>
              <p className="text-xs font-semibold text-gray-400 mb-1.5">{date}</p>
              <div className="bg-white rounded-xl border divide-y overflow-hidden">
                {grouped[date].map(tx => {
                  const cat = categories.find(c => c.name === tx.category)
                  const account = paymentAccounts.find(a => a.name === tx.payment_account)
                  const isCard = tx.payment_type === 'card'
                  return (
                    <div key={tx.id} className="flex items-center gap-3 px-3 py-3">
                      <span className="text-2xl">{cat?.icon || '📦'}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {tx.description || tx.category}
                        </p>
                        <p className="text-xs text-gray-400 flex items-center gap-1">
                          {tx.category}
                          <span className="text-gray-300">·</span>
                          {isCard ? (
                            <span className="inline-flex items-center gap-0.5">
                              <span
                                className="inline-block w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: account?.color || '#6b7280' }}
                              />
                              {tx.payment_account}
                            </span>
                          ) : (
                            <span>현금</span>
                          )}
                        </p>
                      </div>
                      <span className={`font-semibold text-sm shrink-0 ${tx.type === 'income' ? 'text-blue-600' : 'text-red-600'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatKRW(tx.amount)}
                      </span>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="text-gray-300 hover:text-red-400 transition-colors shrink-0 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 하단 입력 버튼 */}
      <Link href="/personal/transactions/new">
        <Button className="w-full bg-blue-600 hover:bg-blue-700 gap-2">
          <PlusCircle className="w-4 h-4" /> 거래 입력
        </Button>
      </Link>
    </div>
  )
}
