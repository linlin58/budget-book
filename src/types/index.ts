export type WorkspaceType = 'personal' | 'association'
export type TransactionType = 'income' | 'expense' | 'transfer'
export type TransactionStatus = 'pending' | 'approved' | 'rejected'
export type MemberRole = 'admin' | 'member'
export type BudgetPeriod = 'monthly' | 'yearly'
export type PaymentType = 'card' | 'cash' | 'bank'

export interface PaymentAccount {
  id: string
  name: string            // e.g. "신한카드", "우리은행"
  type: PaymentType
  color: string
  icon?: string           // 은행/카드 아이콘 이모지
  initial_balance?: number // 사용자가 설정한 시작 잔고
}

export interface Workspace {
  id: string
  type: WorkspaceType
  name: string
  owner_id: string
  created_at: string
}

export interface WorkspaceMember {
  id: string
  workspace_id: string
  user_id: string
  role: MemberRole
  joined_at: string
}

export interface Category {
  id: string
  workspace_id: string
  name: string
  icon: string | null
  color: string | null
  type: TransactionType
  created_at: string
}

export interface Budget {
  id: string
  workspace_id: string
  category: string
  amount: number
  period: BudgetPeriod
  year: number
  month: number | null
  created_at: string
}

export interface Transaction {
  id: string
  workspace_id: string
  user_id: string
  type: TransactionType
  amount: number
  category: string
  description: string | null
  date: string
  status: TransactionStatus
  receipt_url: string | null
  approved_by: string | null
  created_at: string
  payment_type: PaymentType
  payment_account: string | null   // 보내는 계좌 (PaymentAccount.name)
  transfer_to: string | null       // 이체 시 받는 계좌 (PaymentAccount.name)
}
