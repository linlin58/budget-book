import Link from 'next/link'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BookOpen, Users } from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <header className="bg-white border-b px-6 py-4">
        <h1 className="text-xl font-bold text-gray-900">듀얼 가계부</h1>
      </header>

      {/* 메인 */}
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">어떤 가계부를 열까요?</h2>
          <p className="text-gray-500">어떤 가계부를 사용하시겠어요?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* 개인 가계부 */}
          <Link href="/personal">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-blue-400">
              <CardHeader className="text-center py-10">
                <div className="mx-auto mb-4 w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-blue-600" />
                </div>
                <CardTitle className="text-xl">개인 가계부</CardTitle>
                <CardDescription>
                  나만의 수입/지출을 기록하고<br />월별 통계를 확인하세요
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          {/* 학회 가계부 */}
          <Card className="border-2 border-dashed border-gray-300 opacity-60">
            <CardHeader className="text-center py-10">
              <div className="mx-auto mb-4 w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-gray-400" />
              </div>
              <CardTitle className="text-xl text-gray-400">학회 가계부</CardTitle>
              <CardDescription>
                Phase 5에서 추가됩니다<br />멀티유저 공동 가계부
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  )
}
