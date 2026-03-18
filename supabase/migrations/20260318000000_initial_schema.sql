-- ============================================================
-- 듀얼 가계부 초기 스키마
-- ============================================================

-- workspaces: 개인용 또는 학회용 가계부 공간
CREATE TABLE public.workspaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        TEXT NOT NULL CHECK (type IN ('personal', 'association')),
  name        TEXT NOT NULL,
  owner_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- workspace_members: 학회 멤버 (개인용은 사용 안 함)
CREATE TABLE public.workspace_members (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'member')) DEFAULT 'member',
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, user_id)
);

-- categories: 워크스페이스별 카테고리
CREATE TABLE public.categories (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  icon          TEXT,
  color         TEXT,
  type          TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- budgets: 예산 설정
CREATE TABLE public.budgets (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  category      TEXT NOT NULL,
  amount        NUMERIC(12, 2) NOT NULL,
  period        TEXT NOT NULL CHECK (period IN ('monthly', 'yearly')),
  year          INT NOT NULL,
  month         INT CHECK (month BETWEEN 1 AND 12),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- transactions: 거래 내역
CREATE TABLE public.transactions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  amount        NUMERIC(12, 2) NOT NULL,
  category      TEXT NOT NULL,
  description   TEXT,
  date          DATE NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'approved',
  receipt_url   TEXT,
  approved_by   UUID REFERENCES auth.users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- 인덱스
-- ============================================================
CREATE INDEX idx_transactions_workspace_date ON public.transactions(workspace_id, date DESC);
CREATE INDEX idx_transactions_workspace_status ON public.transactions(workspace_id, status);
CREATE INDEX idx_workspace_members_user ON public.workspace_members(user_id);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
ALTER TABLE public.workspaces       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions     ENABLE ROW LEVEL SECURITY;

-- workspaces: 소유자 또는 멤버만 접근
CREATE POLICY "workspace_access" ON public.workspaces
  FOR ALL USING (
    owner_id = auth.uid()
    OR id IN (
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- workspace_members: 같은 워크스페이스 멤버만 조회, 관리자만 수정
CREATE POLICY "members_select" ON public.workspace_members
  FOR SELECT USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "members_manage" ON public.workspace_members
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
    )
  );

-- categories: 워크스페이스 멤버만 접근
CREATE POLICY "categories_access" ON public.categories
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- budgets: 워크스페이스 멤버만 접근
CREATE POLICY "budgets_access" ON public.budgets
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- transactions: 워크스페이스 멤버만 접근
CREATE POLICY "transactions_access" ON public.transactions
  FOR ALL USING (
    workspace_id IN (
      SELECT id FROM public.workspaces WHERE owner_id = auth.uid()
      UNION
      SELECT workspace_id FROM public.workspace_members WHERE user_id = auth.uid()
    )
  );

-- ============================================================
-- 개인용 워크스페이스 자동 생성 (신규 가입 시)
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.workspaces (type, name, owner_id)
  VALUES ('personal', '내 가계부', NEW.id);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 기본 카테고리 삽입 함수 (워크스페이스 생성 후 호출)
-- ============================================================
CREATE OR REPLACE FUNCTION public.insert_default_categories(p_workspace_id UUID, p_type TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF p_type = 'personal' THEN
    INSERT INTO public.categories (workspace_id, name, icon, color, type) VALUES
      (p_workspace_id, '식비',     '🍽️', '#FF6B6B', 'expense'),
      (p_workspace_id, '교통',     '🚌', '#4ECDC4', 'expense'),
      (p_workspace_id, '쇼핑',     '🛍️', '#45B7D1', 'expense'),
      (p_workspace_id, '여가',     '🎮', '#96CEB4', 'expense'),
      (p_workspace_id, '구독',     '📱', '#FFEAA7', 'expense'),
      (p_workspace_id, '의료',     '🏥', '#DDA0DD', 'expense'),
      (p_workspace_id, '기타지출', '💸', '#B0B0B0', 'expense'),
      (p_workspace_id, '급여',     '💰', '#2ECC71', 'income'),
      (p_workspace_id, '용돈',     '🎁', '#3498DB', 'income'),
      (p_workspace_id, '기타수입', '💵', '#27AE60', 'income');
  ELSIF p_type = 'association' THEN
    INSERT INTO public.categories (workspace_id, name, icon, color, type) VALUES
      (p_workspace_id, '행사비',     '🎪', '#FF6B6B', 'expense'),
      (p_workspace_id, '운영비',     '🏢', '#4ECDC4', 'expense'),
      (p_workspace_id, '회의비',     '📋', '#45B7D1', 'expense'),
      (p_workspace_id, '비품',       '📦', '#96CEB4', 'expense'),
      (p_workspace_id, '기타지출',   '💸', '#B0B0B0', 'expense'),
      (p_workspace_id, '회비',       '💰', '#2ECC71', 'income'),
      (p_workspace_id, '외부지원금', '🏆', '#3498DB', 'income'),
      (p_workspace_id, '기타수입',   '💵', '#27AE60', 'income');
  END IF;
END;
$$;
