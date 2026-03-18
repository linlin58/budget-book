'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { getCategories, saveTransaction, getPaymentAccounts, getTransactions } from '@/lib/store'
import { Category, Transaction, TransactionType, PaymentAccount } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CreditCard, Banknote } from 'lucide-react'

export default function EditTransactionPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()

  const [categories, setCategories] = useState<Category[]>([])
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([])
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState('')
  const [paymentAccountId, setPaymentAccountId] = useState('cash')
  const [original, setOriginal] = useState<Transaction | null>(null)

  useEffect(() => {
    const cats = getCategories()
    const accounts = getPaymentAccounts()
    const tx = getTransactions().find(t => t.id === id)
    setCategories(cats)
    setPaymentAccounts(accounts)
    if (!tx) { router.replace('/personal/transactions'); return }
    setOriginal(tx)
    setType(tx.type)
    setAmount(tx.amount.toLocaleString('ko-KR'))
    setCategory(tx.category)
    setDescription(tx.description || '')
    setDate(tx.date)
    // 결제수단 복원
    if (tx.payment_type === 'cash') {
      setPaymentAccountId('cash')
    } else {
      const matched = accounts.find(a => a.name === tx.payment_account)
      setPaymentAccountId(matched?.id || accounts.find(a => a.type === 'card')?.id || 'cash')
    }
  }, [id])

  const filteredCats = categories.filter(c => c.type === type)
  const selectedAccount = paymentAccounts.find(a => a.id === paymentAccountId)
  const cardAccounts = paymentAccounts.filter(a => a.type === 'card')

  function handleTypeChange(t: TransactionType) {
    setType(t)
    const first = categories.find(c => c.type === t)
    setCategory(first?.name || '')
  }

  function handleAmountChange(v: string) {
    const digits = v.replace(/\D/g, '')
    setAmount(digits ? parseInt(digits, 10).toLocaleString('ko-KR') : '')
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!original) return
    const amountNum = parseInt(amount.replace(/,/g, ''), 10)
    if (!amountNum || !category) return
    const account = paymentAccounts.find(a => a.id === paymentAccountId)
    const updated: Transaction = {
      ...original,
      type,
      amount: amountNum,
      category,
      description: description || null,
      date,
      payment_type: account?.type ?? 'cash',
      payment_account: account?.type === 'card' ? account.name : null,
    }
    saveTransaction(updated)
    router.back()
  }

  if (!original) return null

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <h2 className="text-lg font-bold text-gray-800">거래 수정</h2>

      {/* 수입/지출 */}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => handleTypeChange('expense')}
          className={`py-3 rounded-xl font-semibold text-sm transition-colors ${type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
          💸 지출
        </button>
        <button type="button" onClick={() => handleTypeChange('income')}
          className={`py-3 rounded-xl font-semibold text-sm transition-colors ${type === 'income' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
          💰 수입
        </button>
      </div>

      {/* 금액 */}
      <div>
        <Label className="text-gray-700 mb-1 block">금액</Label>
        <div className="relative">
          <Input type="text" inputMode="numeric" value={amount}
            onChange={e => handleAmountChange(e.target.value)}
            placeholder="0" className="pr-8 text-right text-lg font-bold" required />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">원</span>
        </div>
      </div>

      {/* 카테고리 */}
      <div>
        <Label className="text-gray-700 mb-2 block">카테고리</Label>
        <div className="grid grid-cols-4 gap-2">
          {filteredCats.map(cat => (
            <button key={cat.id} type="button" onClick={() => setCategory(cat.name)}
              className={`flex flex-col items-center py-2.5 rounded-xl text-xs font-medium border-2 transition-colors ${
                category === cat.name ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              <span className="text-xl mb-0.5">{cat.icon}</span>
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* 결제수단 */}
      <div>
        <Label className="text-gray-700 mb-2 block">결제수단</Label>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <button type="button" onClick={() => setPaymentAccountId('cash')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
              selectedAccount?.type === 'cash' ? 'border-gray-500 bg-gray-100 text-gray-800' : 'border-transparent bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
            <Banknote className="w-4 h-4" /> 현금
          </button>
          <button type="button" onClick={() => { const first = cardAccounts[0]; if (first) setPaymentAccountId(first.id) }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
              selectedAccount?.type === 'card' ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
            <CreditCard className="w-4 h-4" /> 카드
          </button>
        </div>
        {selectedAccount?.type === 'card' && (
          <div className="grid grid-cols-3 gap-2">
            {cardAccounts.map(account => (
              <button key={account.id} type="button" onClick={() => setPaymentAccountId(account.id)}
                className={`py-2 px-2 rounded-xl text-xs font-medium border-2 transition-colors ${
                  paymentAccountId === account.id ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                <span className="inline-block w-2 h-2 rounded-full mr-1" style={{ backgroundColor: account.color }} />
                {account.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 날짜 */}
      <div>
        <Label className="text-gray-700 mb-1 block">날짜</Label>
        <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
      </div>

      {/* 메모 */}
      <div>
        <Label className="text-gray-700 mb-1 block">메모 (선택)</Label>
        <Input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="어디서, 뭘 샀는지..." />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()} className="py-6">
          취소
        </Button>
        <Button type="submit" className="bg-blue-600 hover:bg-blue-700 py-6 font-bold" disabled={!amount || !category}>
          수정 완료
        </Button>
      </div>
    </form>
  )
}
