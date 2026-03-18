import { Transaction, Category, Budget, PaymentAccount } from '@/types'

const KEYS = {
  transactions: 'budget_transactions',
  categories: 'budget_categories',
  budgets: 'budget_budgets',
  paymentAccounts: 'budget_payment_accounts',
}

function load<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function save<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

// Transactions
export function getTransactions(): Transaction[] {
  return load<Transaction[]>(KEYS.transactions, [])
}

export function saveTransaction(tx: Transaction) {
  const all = getTransactions()
  const idx = all.findIndex(t => t.id === tx.id)
  if (idx >= 0) all[idx] = tx
  else all.unshift(tx)
  save(KEYS.transactions, all)
}

export function deleteTransaction(id: string) {
  const all = getTransactions().filter(t => t.id !== id)
  save(KEYS.transactions, all)
}

// Categories
export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'workspace_id' | 'created_at'>[] = [
  { name: '식비', icon: '🍚', color: '#ef4444', type: 'expense' },
  { name: '교통', icon: '🚌', color: '#f97316', type: 'expense' },
  { name: '쇼핑', icon: '🛍️', color: '#a855f7', type: 'expense' },
  { name: '여가', icon: '🎮', color: '#3b82f6', type: 'expense' },
  { name: '구독', icon: '📱', color: '#06b6d4', type: 'expense' },
  { name: '의료', icon: '🏥', color: '#ec4899', type: 'expense' },
  { name: '주거', icon: '🏠', color: '#84cc16', type: 'expense' },
  { name: '기타', icon: '📦', color: '#6b7280', type: 'expense' },
  { name: '급여', icon: '💰', color: '#22c55e', type: 'income' },
  { name: '부수입', icon: '💵', color: '#10b981', type: 'income' },
]

export function getCategories(): Category[] {
  const saved = load<Category[]>(KEYS.categories, [])
  if (saved.length > 0) return saved
  // 처음 실행 시 기본 카테고리 초기화
  const defaults: Category[] = DEFAULT_CATEGORIES.map((c, i) => ({
    ...c,
    id: `default_${i}`,
    workspace_id: 'personal',
    created_at: new Date().toISOString(),
  }))
  save(KEYS.categories, defaults)
  return defaults
}

// Payment Accounts
export const DEFAULT_PAYMENT_ACCOUNTS: PaymentAccount[] = [
  // 현금
  { id: 'cash',           name: '현금',       type: 'cash', color: '#6b7280', icon: '💵' },
  // 통장
  { id: 'woori_bank',     name: '우리은행',     type: 'bank', color: '#007ac2', icon: '🏦' },
  { id: 'shinhan_invest', name: '신한금융투자', type: 'bank', color: '#003087', icon: '📈' },
  { id: 'kakao_bank',     name: '카카오뱅크',   type: 'bank', color: '#f9e000', icon: '🟡' },
  // 카드
  { id: 'woori_card',     name: '우리카드',     type: 'card', color: '#007ac2', icon: '💳' },
  { id: 'samsung_card',   name: '삼성카드',     type: 'card', color: '#1428a0', icon: '💳' },
]

const PAYMENT_ACCOUNTS_VERSION = '3'

export function getPaymentAccounts(): PaymentAccount[] {
  // 버전이 다르면 기본값으로 초기화
  const savedVersion = typeof window !== 'undefined' ? localStorage.getItem('budget_payment_accounts_version') : null
  if (savedVersion !== PAYMENT_ACCOUNTS_VERSION) {
    save(KEYS.paymentAccounts, DEFAULT_PAYMENT_ACCOUNTS)
    localStorage.setItem('budget_payment_accounts_version', PAYMENT_ACCOUNTS_VERSION)
    return DEFAULT_PAYMENT_ACCOUNTS
  }
  const saved = load<PaymentAccount[]>(KEYS.paymentAccounts, [])
  if (saved.length > 0) return saved
  save(KEYS.paymentAccounts, DEFAULT_PAYMENT_ACCOUNTS)
  return DEFAULT_PAYMENT_ACCOUNTS
}

export function savePaymentAccount(account: PaymentAccount) {
  const all = getPaymentAccounts()
  const idx = all.findIndex(a => a.id === account.id)
  if (idx >= 0) all[idx] = account
  else all.push(account)
  save(KEYS.paymentAccounts, all)
}

export function deletePaymentAccount(id: string) {
  const all = getPaymentAccounts().filter(a => a.id !== id)
  save(KEYS.paymentAccounts, all)
}

// 특정 계좌의 시작 잔고 업데이트
export function updateInitialBalance(id: string, balance: number) {
  const all = getPaymentAccounts()
  const idx = all.findIndex(a => a.id === id)
  if (idx >= 0) {
    all[idx] = { ...all[idx], initial_balance: balance }
    save(KEYS.paymentAccounts, all)
  }
}

// 계좌별 현재 잔고 = 시작잔고 + 수입 - 지출 - 이체출금 + 이체입금
export function getAccountBalances(): Record<string, number> {
  const accounts = getPaymentAccounts()
  const txs = getTransactions()
  const balances: Record<string, number> = {}
  accounts.forEach(acc => {
    const initial = acc.initial_balance ?? 0
    let net = 0
    txs.forEach(t => {
      if (t.type === 'transfer') {
        if (t.payment_account === acc.name) net -= t.amount   // 보낸 계좌: 차감
        if (t.transfer_to === acc.name)     net += t.amount   // 받은 계좌: 증가
      } else if (t.payment_account === acc.name) {
        net += t.type === 'income' ? t.amount : -t.amount
      }
    })
    balances[acc.id] = initial + net
  })
  return balances
}

// Budgets
export function getBudgets(): Budget[] {
  return load<Budget[]>(KEYS.budgets, [])
}

export function saveBudget(budget: Budget) {
  const all = getBudgets()
  const idx = all.findIndex(b => b.id === budget.id)
  if (idx >= 0) all[idx] = budget
  else all.push(budget)
  save(KEYS.budgets, all)
}

// 월별 집계
export function getMonthlySummary(year: number, month: number) {
  const txs = getTransactions().filter(t => {
    const d = new Date(t.date)
    return d.getFullYear() === year && d.getMonth() + 1 === month
  })
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return { income, expense, balance: income - expense, transactions: txs }
}

// 카테고리별 집계
export function getCategoryTotals(year: number, month: number) {
  const { transactions } = getMonthlySummary(year, month)
  const totals: Record<string, number> = {}
  transactions.forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount
  })
  return totals
}

// 일별 집계 (달력용)
export function getDailyTotals(
  year: number,
  month: number
): Record<string, { income: number; expense: number }> {
  const txs = getTransactions().filter(t => {
    const d = new Date(t.date)
    return d.getFullYear() === year && d.getMonth() + 1 === month
  })
  const totals: Record<string, { income: number; expense: number }> = {}
  txs.forEach(t => {
    if (!totals[t.date]) totals[t.date] = { income: 0, expense: 0 }
    if (t.type === 'income') totals[t.date].income += t.amount
    else totals[t.date].expense += t.amount
  })
  return totals
}
