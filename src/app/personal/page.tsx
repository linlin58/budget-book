'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  PlusCircle, TrendingDown, TrendingUp, Wallet,
  Pencil, Trash2, X, Check,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import CalendarView from '@/components/CalendarView'
import {
  getMonthlySummary,
  getCategories,
  getCategoryTotals,
  getDailyTotals,
  getPaymentAccounts,
  getAccountBalances,
  updateInitialBalance,
  deleteTransaction,
} from '@/lib/store'
import { Category, PaymentAccount, Transaction } from '@/types'

function formatKRW(amount: number) {
  return amount.toLocaleString('ko-KR') + '원'
}
function formatDate(dateStr: string) {
  const d = new Date(dateStr)
  return `${d.getMonth() + 1}월 ${d.getDate()}일`
}

export default function PersonalPage() {
  const router = useRouter()
  const now = new Date()

  const [year, setYear]                 = useState(now.getFullYear())
  const [month, setMonth]               = useState(now.getMonth() + 1)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [summary, setSummary]           = useState({ income: 0, expense: 0, balance: 0, transactions: [] as Transaction[] })
  const [categories, setCategories]     = useState<Category[]>([])
  const [catTotals, setCatTotals]       = useState<Record<string, number>>({})
  const [dailyTotals, setDailyTotals]   = useState<Record<string, { income: number; expense: number }>>({})
  const [accounts, setAccounts]         = useState<PaymentAccount[]>([])
  const [balances, setBalances]         = useState<Record<string, number>>({})
  const [editingId, setEditingId]       = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')

  useEffect(() => {
    setCategories(getCategories())
    setAccounts(getPaymentAccounts())
    refresh()
  }, [year, month])

  function refresh() {
    setSummary(getMonthlySummary(year, month))
    setCatTotals(getCategoryTotals(year, month))
    setDailyTotals(getDailyTotals(year, month))
    setBalances(getAccountBalances())
  }

  function handleDelete(id: string) {
    if (!confirm('이 거래를 삭제할까요?')) return
    deleteTransaction(id)
    refresh()
  }

  function handleMonthChange(y: number, m: number) {
    setYear(y); setMonth(m); setSelectedDate(null)
  }

  function startEdit(acc: PaymentAccount) {
    setEditingId(acc.id)
    setEditingValue((acc.initial_balance ?? 0).toLocaleString('ko-KR'))
  }
  function handleEditChange(v: string) {
    const digits = v.replace(/\D/g, '')
    setEditingValue(digits ? parseInt(digits, 10).toLocaleString('ko-KR') : '')
  }
  function saveEdit(id: string) {
    const num = parseInt(editingValue.replace(/,/g, ''), 10) || 0
    updateInitialBalance(id, num)
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, initial_balance: num } : a))
    setEditingId(null)
    refresh()
  }

  const totalAssets = accounts
    .filter(a => a.type !== 'card')
    .reduce((sum, a) => sum + (balances[a.id] ?? 0), 0)

  const expenseCategories = categories.filter(c => c.type === 'expense')
  const displayedTxs = selectedDate
    ? summary.transactions.filter(t => t.date === selectedDate)
    : summary.transactions.slice(0, 10)

  return (
    <div className="space-y-5">

      {/* ════════════════════════════════
          상단: 수입 / 지출 / 잔액 (풀너비)
          ════════════════════════════════ */}
      <div className="grid grid-cols-3 gap-4">
        {/* 수입 */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-semibold text-blue-600">수입</span>
            </div>
            <p className="text-2xl font-extrabold text-blue-700 tracking-tight">
              {summary.income.toLocaleString('ko-KR')}
            </p>
            <p className="text-xs text-blue-400 mt-0.5">원</p>
          </CardContent>
        </Card>

        {/* 지출 */}
        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <TrendingDown className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-semibold text-red-600">지출</span>
            </div>
            <p className="text-2xl font-extrabold text-red-700 tracking-tight">
              {summary.expense.toLocaleString('ko-KR')}
            </p>
            <p className="text-xs text-red-400 mt-0.5">원</p>
          </CardContent>
        </Card>

        {/* 잔액 */}
        <Card className={`bg-gradient-to-br border ${
          summary.balance >= 0
            ? 'from-green-50 to-green-100 border-green-200'
            : 'from-orange-50 to-orange-100 border-orange-200'
        }`}>
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                summary.balance >= 0 ? 'bg-green-500' : 'bg-orange-500'
              }`}>
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <span className={`text-sm font-semibold ${summary.balance >= 0 ? 'text-green-600' : 'text-orange-600'}`}>
                잔액
              </span>
            </div>
            <p className={`text-2xl font-extrabold tracking-tight ${
              summary.balance >= 0 ? 'text-green-700' : 'text-orange-700'
            }`}>
              {Math.abs(summary.balance).toLocaleString('ko-KR')}
            </p>
            <p className={`text-xs mt-0.5 ${summary.balance >= 0 ? 'text-green-400' : 'text-orange-400'}`}>
              {summary.balance < 0 ? '- ' : ''}원
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ════════════════════════════════
          중단: 달력(왼쪽) + 자산/카테고리(오른쪽)
          ════════════════════════════════ */}
      <div className="lg:grid lg:grid-cols-[500px_1fr] lg:gap-5 lg:items-stretch space-y-4 lg:space-y-0">

        {/* 달력 */}
        <div className="h-full flex flex-col">
          {selectedDate && (
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-700">{year}년 {month}월</span>
              <button
                onClick={() => setSelectedDate(null)}
                className="flex items-center gap-1 text-xs text-blue-500 bg-blue-50 px-2 py-1 rounded-full hover:bg-blue-100 transition-colors"
              >
                {formatDate(selectedDate)} 선택 중
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          <div className="flex-1">
            <CalendarView
              year={year}
              month={month}
              dailyTotals={dailyTotals}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              onMonthChange={handleMonthChange}
            />
          </div>
        </div>

        {/* 오른쪽: 내 자산 + 카테고리별 지출 */}
        <div className="flex flex-col gap-4 h-full">

          {/* 내 자산 */}
          <Card>
            <CardHeader className="pb-2 pt-4 flex-row items-center justify-between">
              <CardTitle className="text-sm text-gray-600">내 자산</CardTitle>
              <span className={`text-sm font-bold ${totalAssets >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                총 {formatKRW(totalAssets)}
              </span>
            </CardHeader>
            <CardContent className="space-y-1 pb-3">
              {accounts.map(acc => {
                const bal = balances[acc.id] ?? 0
                const isEditing = editingId === acc.id
                return (
                  <div key={acc.id} className="flex items-center gap-2.5 px-1 py-2 rounded-lg hover:bg-gray-50 group">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0"
                      style={{ backgroundColor: acc.color + '20', border: `2px solid ${acc.color}40` }}
                    >
                      {acc.icon ?? '💳'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{acc.name}</p>
                      <p className="text-[10px] text-gray-400">
                        {acc.type === 'cash' ? '현금' : acc.type === 'bank' ? '통장' : '카드'}
                      </p>
                    </div>
                    {isEditing ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="relative">
                          <input
                            autoFocus
                            type="text"
                            inputMode="numeric"
                            value={editingValue}
                            onChange={e => handleEditChange(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') saveEdit(acc.id)
                              if (e.key === 'Escape') setEditingId(null)
                            }}
                            className="w-28 text-right text-sm font-semibold border border-blue-300 rounded-lg px-2 py-1 pr-5 focus:outline-none focus:ring-2 focus:ring-blue-200"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400">원</span>
                        </div>
                        <button onClick={() => saveEdit(acc.id)} className="p-1.5 text-green-500 hover:bg-green-50 rounded-lg">
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-1.5 text-gray-400 hover:bg-gray-100 rounded-lg">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`text-sm font-bold ${bal >= 0 ? 'text-gray-800' : 'text-red-500'}`}>
                          {formatKRW(bal)}
                        </span>
                        <button
                          onClick={() => startEdit(acc)}
                          className="p-1.5 text-gray-200 hover:text-blue-400 hover:bg-blue-50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
              <p className="text-[10px] text-gray-400 pt-1 text-center">✏️ 마우스를 올리면 시작 금액 수정 가능</p>
            </CardContent>
          </Card>

          {/* 카테고리별 지출 */}
          {Object.keys(catTotals).length > 0 && (
            <Card className="flex-1 flex flex-col">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-gray-600">카테고리별 지출</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 flex-1">
                {expenseCategories
                  .filter(c => catTotals[c.name])
                  .sort((a, b) => (catTotals[b.name] || 0) - (catTotals[a.name] || 0))
                  .slice(0, 6)
                  .map(cat => {
                    const amount = catTotals[cat.name] || 0
                    const pct = summary.expense > 0 ? Math.round((amount / summary.expense) * 100) : 0
                    return (
                      <div key={cat.id}>
                        <div className="flex justify-between text-sm mb-1">
                          <span>{cat.icon} {cat.name}</span>
                          <span className="font-medium">
                            {formatKRW(amount)}{' '}
                            <span className="text-gray-400 text-xs">{pct}%</span>
                          </span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, backgroundColor: cat.color || '#6b7280' }}
                          />
                        </div>
                      </div>
                    )
                  })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ════════════════════════════════
          하단: 최근 거래 (풀너비)
          ════════════════════════════════ */}
      <Card>
        <CardHeader className="pb-2 flex-row items-center justify-between">
          <CardTitle className="text-sm text-gray-600">
            {selectedDate ? `${formatDate(selectedDate)} 내역` : `${year}년 ${month}월 거래 내역`}
          </CardTitle>
          {!selectedDate && (
            <Link href="/personal/transactions" className="text-xs text-blue-500">
              전체 보기
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {displayedTxs.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <p className="text-3xl mb-2">📭</p>
              <p className="text-sm">
                {selectedDate ? '이 날의 거래 내역이 없습니다' : '거래 내역이 없습니다'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {displayedTxs.map(tx => {
                const cat = categories.find(c => c.name === tx.category)
                const isTransfer = tx.type === 'transfer'
                return (
                  <div key={tx.id} className="flex items-center gap-3 py-3">
                    <span className="text-xl shrink-0">{isTransfer ? '🔄' : (cat?.icon || '📦')}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {tx.description || (isTransfer ? '이체' : tx.category)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {tx.date}
                        {isTransfer
                          ? ` · ${tx.payment_account} → ${tx.transfer_to}`
                          : ` · ${tx.category}${tx.payment_account ? ` · ${tx.payment_account}` : ''}`
                        }
                      </p>
                    </div>
                    <span className={`font-bold text-base shrink-0 ${
                      isTransfer ? 'text-violet-600' :
                      tx.type === 'income' ? 'text-blue-600' : 'text-red-600'
                    }`}>
                      {isTransfer ? '↔ ' : tx.type === 'income' ? '+' : '-'}
                      {tx.amount.toLocaleString('ko-KR')}원
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => router.push(`/personal/transactions/${tx.id}`)}
                        className="p-1.5 text-gray-300 hover:text-blue-500 transition-colors rounded-lg hover:bg-blue-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="p-1.5 text-gray-300 hover:text-red-400 transition-colors rounded-lg hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 거래 입력 버튼 */}
      <Link href="/personal/transactions/new">
        <Button className="w-full gap-2 bg-blue-600 hover:bg-blue-700 py-6 text-base font-bold">
          <PlusCircle className="w-5 h-5" />
          거래 입력하기
        </Button>
      </Link>

    </div>
  )
}
