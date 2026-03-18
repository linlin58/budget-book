'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getCategories, saveTransaction, getPaymentAccounts } from '@/lib/store'
import { Category, Transaction, TransactionType, PaymentAccount } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ArrowLeftRight } from 'lucide-react'

export default function NewTransactionPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>([])
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentAccountId, setPaymentAccountId] = useState('cash')
  const [transferToId, setTransferToId] = useState('')   // 이체 받는 계좌

  useEffect(() => {
    const cats = getCategories()
    const accounts = getPaymentAccounts()
    setCategories(cats)
    setPaymentAccounts(accounts)
    setCategory(cats.find(c => c.type === 'expense')?.name || '')
    // 이체 기본값: 첫 번째 통장 → 두 번째 통장
    const banks = accounts.filter(a => a.type !== 'card')
    if (banks.length >= 2) {
      setPaymentAccountId(banks[0].id)
      setTransferToId(banks[1].id)
    } else if (banks.length === 1) {
      setPaymentAccountId(banks[0].id)
    }
  }, [])

  const filteredCats = categories.filter(c => c.type === type)
  const selectedAccount = paymentAccounts.find(a => a.id === paymentAccountId)
  const nonCardAccounts = paymentAccounts.filter(a => a.type !== 'card')
  const cardAccounts    = paymentAccounts.filter(a => a.type === 'card')
  const allAccounts     = paymentAccounts

  function handleTypeChange(t: TransactionType) {
    setType(t)
    if (t !== 'transfer') {
      const first = categories.find(c => c.type === t)
      setCategory(first?.name || '')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amountNum = parseInt(amount.replace(/,/g, ''), 10)
    if (!amountNum || amountNum <= 0) return
    if (type !== 'transfer' && !category) return
    if (type === 'transfer' && paymentAccountId === transferToId) return

    const fromAccount = paymentAccounts.find(a => a.id === paymentAccountId)
    const toAccount   = paymentAccounts.find(a => a.id === transferToId)

    const tx: Transaction = {
      id: crypto.randomUUID(),
      workspace_id: 'personal',
      user_id: 'local',
      type,
      amount: amountNum,
      category: type === 'transfer' ? '이체' : category,
      description: description || null,
      date,
      status: 'approved',
      receipt_url: null,
      approved_by: null,
      created_at: new Date().toISOString(),
      payment_type: fromAccount?.type ?? 'cash',
      payment_account: fromAccount?.name ?? null,
      transfer_to: type === 'transfer' ? (toAccount?.name ?? null) : null,
    }
    saveTransaction(tx)
    router.push('/personal')
  }

  function handleAmountChange(v: string) {
    const digits = v.replace(/\D/g, '')
    setAmount(digits ? parseInt(digits, 10).toLocaleString('ko-KR') : '')
  }

  const isTransfer = type === 'transfer'

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <h2 className="text-lg font-bold text-gray-800">거래 입력</h2>

      {/* 수입 / 지출 / 이체 선택 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => handleTypeChange('expense')}
          className={`py-3 rounded-xl font-semibold text-sm transition-colors ${
            type === 'expense' ? 'bg-red-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          💸 지출
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange('income')}
          className={`py-3 rounded-xl font-semibold text-sm transition-colors ${
            type === 'income' ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          💰 수입
        </button>
        <button
          type="button"
          onClick={() => handleTypeChange('transfer')}
          className={`py-3 rounded-xl font-semibold text-sm transition-colors ${
            type === 'transfer' ? 'bg-violet-500 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
          }`}
        >
          🔄 이체
        </button>
      </div>

      {/* 금액 */}
      <div>
        <Label className="text-gray-700 mb-1 block">금액</Label>
        <div className="relative">
          <Input
            type="text"
            inputMode="numeric"
            value={amount}
            onChange={e => handleAmountChange(e.target.value)}
            placeholder="0"
            className="pr-8 text-right text-lg font-bold"
            required
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">원</span>
        </div>
      </div>

      {/* 이체: 보내는 계좌 → 받는 계좌 */}
      {isTransfer ? (
        <div className="space-y-3">
          <div>
            <Label className="text-gray-700 mb-2 block">보내는 계좌</Label>
            <div className="grid grid-cols-3 gap-2">
              {allAccounts.map(acc => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setPaymentAccountId(acc.id)}
                  className={`flex flex-col items-center py-2.5 px-2 rounded-xl text-xs font-medium border-2 transition-colors ${
                    paymentAccountId === acc.id
                      ? 'border-violet-400 bg-violet-50 text-violet-700'
                      : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span className="text-base mb-0.5">{acc.icon ?? '💳'}</span>
                  {acc.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center text-violet-400 gap-2 py-1">
            <ArrowLeftRight className="w-4 h-4" />
            <span className="text-xs font-medium">이체</span>
          </div>

          <div>
            <Label className="text-gray-700 mb-2 block">받는 계좌</Label>
            <div className="grid grid-cols-3 gap-2">
              {allAccounts
                .filter(a => a.id !== paymentAccountId)
                .map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setTransferToId(acc.id)}
                    className={`flex flex-col items-center py-2.5 px-2 rounded-xl text-xs font-medium border-2 transition-colors ${
                      transferToId === acc.id
                        ? 'border-violet-400 bg-violet-50 text-violet-700'
                        : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <span className="text-base mb-0.5">{acc.icon ?? '💳'}</span>
                    {acc.name}
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 카테고리 */}
          <div>
            <Label className="text-gray-700 mb-2 block">카테고리</Label>
            <div className="grid grid-cols-4 gap-2">
              {filteredCats.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`flex flex-col items-center py-2.5 rounded-xl text-xs font-medium transition-colors border-2 ${
                    category === cat.name
                      ? 'border-blue-400 bg-blue-50 text-blue-700'
                      : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <span className="text-xl mb-0.5">{cat.icon}</span>
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* 결제수단 */}
          <div className="space-y-3">
            <Label className="text-gray-700 block">결제수단</Label>

            {/* 위: 현금 · 통장 */}
            <div>
              <p className="text-[11px] font-semibold text-gray-400 mb-1.5 tracking-wide uppercase">현금 · 통장</p>
              <div className="grid grid-cols-3 gap-2">
                {nonCardAccounts.map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => setPaymentAccountId(acc.id)}
                    className={`flex flex-col items-center py-2.5 px-2 rounded-xl text-xs font-medium border-2 transition-colors ${
                      paymentAccountId === acc.id
                        ? 'border-blue-400 bg-blue-50 text-blue-700'
                        : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <span className="text-base mb-0.5">{acc.icon ?? '💵'}</span>
                    {acc.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 구분선 */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
            </div>

            {/* 아래: 카드 */}
            {cardAccounts.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-gray-400 mb-1.5 tracking-wide uppercase">카드</p>
                <div className="grid grid-cols-3 gap-2">
                  {cardAccounts.map(acc => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setPaymentAccountId(acc.id)}
                      className={`flex flex-col items-center py-2.5 px-2 rounded-xl text-xs font-medium border-2 transition-colors ${
                        paymentAccountId === acc.id
                          ? 'border-purple-400 bg-purple-50 text-purple-700'
                          : 'border-transparent bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <span className="text-base mb-0.5">{acc.icon ?? '💳'}</span>
                      {acc.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* 날짜 */}
      <div>
        <Label className="text-gray-700 mb-1 block">날짜</Label>
        <Input
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          required
        />
      </div>

      {/* 메모 */}
      <div>
        <Label className="text-gray-700 mb-1 block">메모 (선택)</Label>
        <Input
          type="text"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder={isTransfer ? '이체 목적, 메모...' : '어디서, 뭘 샀는지...'}
        />
      </div>

      <Button
        type="submit"
        className={`w-full py-6 text-base font-bold ${
          isTransfer ? 'bg-violet-500 hover:bg-violet-600' :
          type === 'income' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-red-500 hover:bg-red-600'
        }`}
        disabled={
          !amount ||
          (isTransfer ? (!paymentAccountId || !transferToId || paymentAccountId === transferToId) : !category)
        }
      >
        {isTransfer ? '🔄 이체 저장' : type === 'income' ? '💰 수입 저장' : '💸 지출 저장'}
      </Button>
    </form>
  )
}
