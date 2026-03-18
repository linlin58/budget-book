'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

interface DayData {
  income: number
  expense: number
}

interface CalendarViewProps {
  year: number
  month: number
  dailyTotals: Record<string, DayData>
  selectedDate: string | null
  onSelectDate: (date: string | null) => void
  onMonthChange: (year: number, month: number) => void
}

function fmtCompact(amount: number): string {
  if (amount === 0) return ''
  if (amount >= 100_000_000) return `${Math.floor(amount / 100_000_000)}억`
  if (amount >= 10_000) return `${(amount / 10_000).toFixed(amount % 10_000 === 0 ? 0 : 1)}만`
  return amount.toLocaleString('ko-KR')
}

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

export default function CalendarView({
  year,
  month,
  dailyTotals,
  selectedDate,
  onSelectDate,
  onMonthChange,
}: CalendarViewProps) {
  const today = new Date()
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const firstDayOfWeek = new Date(year, month - 1, 1).getDay()
  const daysInMonth = new Date(year, month, 0).getDate()

  const weeks: (number | null)[][] = []
  let week: (number | null)[] = Array(firstDayOfWeek).fill(null)
  for (let d = 1; d <= daysInMonth; d++) {
    week.push(d)
    if (week.length === 7) { weeks.push(week); week = [] }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null)
    weeks.push(week)
  }

  function prevMonth() {
    if (month === 1) onMonthChange(year - 1, 12)
    else onMonthChange(year, month - 1)
  }
  function nextMonth() {
    if (month === 12) onMonthChange(year + 1, 1)
    else onMonthChange(year, month + 1)
  }

  return (
    <Card className="h-full shadow-sm flex flex-col">
      {/* 헤더 */}
      <CardHeader className="pb-3 pt-5 px-5">
        <div className="flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <span className="font-extrabold text-lg text-gray-900">
              {year}년 {month}월
            </span>
          </div>
          <button
            onClick={nextMonth}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </CardHeader>

      <CardContent className="px-3 pb-5 flex-1 flex flex-col">
        {/* 요일 헤더 */}
        <div className="grid grid-cols-7 mb-2">
          {DAY_LABELS.map((label, i) => (
            <div
              key={label}
              className={`text-center text-xs font-bold py-1.5 ${
                i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        {/* 날짜 그리드 */}
        <div className="space-y-1">
          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 gap-1">
              {week.map((day, di) => {
                if (!day) return <div key={di} className="min-h-[76px]" />

                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const data = dailyTotals[dateStr]
                const isToday    = dateStr === todayStr
                const isSelected = dateStr === selectedDate
                const isSun = di === 0
                const isSat = di === 6
                const hasData = data && (data.income > 0 || data.expense > 0)

                return (
                  <button
                    key={di}
                    onClick={() => onSelectDate(isSelected ? null : dateStr)}
                    className={`
                      relative flex flex-col items-center pt-2.5 pb-2 px-1 rounded-xl
                      transition-all min-h-[90px] w-full
                      ${isSelected
                        ? 'bg-blue-500 shadow-lg scale-[0.97]'
                        : isToday
                        ? 'bg-blue-50 ring-2 ring-blue-300'
                        : hasData
                        ? 'hover:bg-gray-50 hover:shadow-sm'
                        : 'hover:bg-gray-50'
                      }
                    `}
                  >
                    {/* 날짜 숫자 */}
                    <span
                      className={`text-sm font-bold leading-6 ${
                        isSelected
                          ? 'text-white'
                          : isToday
                          ? 'text-blue-600'
                          : isSun
                          ? 'text-red-400'
                          : isSat
                          ? 'text-blue-400'
                          : 'text-gray-800'
                      }`}
                    >
                      {day}
                    </span>

                    {/* 수입 */}
                    {data?.income > 0 && (
                      <span
                        className={`text-[11px] leading-snug font-semibold mt-1 ${
                          isSelected ? 'text-blue-100' : 'text-blue-500'
                        }`}
                      >
                        +{fmtCompact(data.income)}
                      </span>
                    )}

                    {/* 지출 */}
                    {data?.expense > 0 && (
                      <span
                        className={`text-[11px] leading-snug font-semibold mt-0.5 ${
                          isSelected ? 'text-red-200' : 'text-red-400'
                        }`}
                      >
                        -{fmtCompact(data.expense)}
                      </span>
                    )}

                    {/* 거래 있는 날 점 표시 */}
                    {hasData && !isSelected && (
                      <span className="absolute bottom-2 w-1.5 h-1.5 rounded-full bg-gray-300" />
                    )}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* 범례 */}
        <div className="flex items-center justify-center gap-5 mt-4 pt-3 border-t border-gray-100">
          <span className="flex items-center gap-1.5 text-xs text-blue-500 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block" />
            수입
          </span>
          <span className="flex items-center gap-1.5 text-xs text-red-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400 inline-block" />
            지출
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-400 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-100 ring-2 ring-blue-300 inline-block" />
            오늘
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
