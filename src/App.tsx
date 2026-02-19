import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, LogIn, LogOut, Search } from 'lucide-react'
import { type DateRange } from 'react-day-picker'

import { AttendanceTable } from './components/attendance-table'
import { DateRangePicker } from './components/date-range-picker'
import { Button } from './components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card'
import { Input } from './components/ui/input'
import { useAttendance } from './hooks/useAttendance'
import type { AttendanceRecord } from './types/attendance'

type ActionFeedback = {
  type: 'success' | 'error'
  message: string
}

function formatMinutesToKorean(minutes: number) {
  const safeMinutes = Math.max(0, minutes)
  const hours = Math.floor(safeMinutes / 60)
  const remainMinutes = safeMinutes % 60

  if (hours === 0) {
    return `${remainMinutes}분`
  }

  if (remainMinutes === 0) {
    return `${hours}시간`
  }

  return `${hours}시간 ${remainMinutes}분`
}

function toDateTimeLocalValue(value: string | null) {
  if (!value) return ''
  const date = new Date(value)
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return offsetDate.toISOString().slice(0, 16)
}

function toIsoStringOrNull(value: string) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

function App() {
  const [employeeName, setEmployeeName] = useState('')
  const [searchName, setSearchName] = useState('')
  const [dateRange, setDateRange] = useState<DateRange>()
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [showPasswordManager, setShowPasswordManager] = useState(false)
  const [currentPasswordInput, setCurrentPasswordInput] = useState('')
  const [nextPasswordInput, setNextPasswordInput] = useState('')
  const [nextPasswordConfirmInput, setNextPasswordConfirmInput] = useState('')
  const [editTarget, setEditTarget] = useState<AttendanceRecord | null>(null)
  const [editClockInValue, setEditClockInValue] = useState('')
  const [editClockOutValue, setEditClockOutValue] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [isOwnerActionLoading, setIsOwnerActionLoading] = useState(false)

  const {
    records,
    totalCount,
    totalWorkMinutes,
    completedWorkCount,
    isLoading,
    isSubmitting,
    error,
    fetchRecords,
    clockIn,
    clockOut,
    changeOwnerPassword,
    updateAttendanceTimes,
  } = useAttendance()

  const filters = useMemo(
    () => ({
      employeeName: searchName,
      fromDate: dateRange?.from,
      toDate: dateRange?.to,
    }),
    [searchName, dateRange]
  )

  useEffect(() => {
    void fetchRecords(filters, { page, pageSize })
  }, [fetchRecords, filters, page, pageSize])

  const handleClockIn = async () => {
    const result = await clockIn(employeeName)
    setFeedback({
      type: result.success ? 'success' : 'error',
      message: result.message,
    })
    if (result.success) {
      setPage(1)
      void fetchRecords(filters, { page: 1, pageSize })
    }
  }

  const handleClockOut = async () => {
    const result = await clockOut(employeeName)
    setFeedback({
      type: result.success ? 'success' : 'error',
      message: result.message,
    })
    if (result.success) {
      setPage(1)
      void fetchRecords(filters, { page: 1, pageSize })
    }
  }

  const resetFilters = () => {
    setSearchName('')
    setDateRange(undefined)
    setPage(1)
  }

  const handleSearchRecords = async () => {
    setPage(1)
    await fetchRecords(filters, { page: 1, pageSize })
  }

  const openEditPanel = (record: AttendanceRecord) => {
    setEditTarget(record)
    setEditClockInValue(toDateTimeLocalValue(record.clock_in_time))
    setEditClockOutValue(toDateTimeLocalValue(record.clock_out_time))
    setEditPassword('')
  }

  const closeEditPanel = () => {
    setEditTarget(null)
    setEditClockInValue('')
    setEditClockOutValue('')
    setEditPassword('')
  }

  const handleChangeOwnerPassword = async () => {
    if (!currentPasswordInput.trim()) {
      setFeedback({ type: 'error', message: '현재(초기) 비밀번호를 입력해 주세요.' })
      return
    }

    if (!nextPasswordInput.trim()) {
      setFeedback({ type: 'error', message: '새 비밀번호를 입력해 주세요.' })
      return
    }

    if (nextPasswordInput !== nextPasswordConfirmInput) {
      setFeedback({ type: 'error', message: '새 비밀번호 확인 값이 일치하지 않습니다.' })
      return
    }

    setIsOwnerActionLoading(true)
    const result = await changeOwnerPassword(currentPasswordInput, nextPasswordInput)
    setIsOwnerActionLoading(false)
    setFeedback({
      type: result.success ? 'success' : 'error',
      message: result.message,
    })

    if (result.success) {
      setCurrentPasswordInput('')
      setNextPasswordInput('')
      setNextPasswordConfirmInput('')
      setShowPasswordManager(false)
    }
  }

  const handleSaveEditedTime = async () => {
    if (!editTarget) {
      return
    }

    if (!editPassword.trim()) {
      setFeedback({ type: 'error', message: '수정을 위해 사장님 비밀번호를 입력해 주세요.' })
      return
    }

    const result = await updateAttendanceTimes({
      recordId: editTarget.id,
      clockInTime: toIsoStringOrNull(editClockInValue),
      clockOutTime: toIsoStringOrNull(editClockOutValue),
      ownerPassword: editPassword,
      currentDate: editTarget.date,
    })

    setFeedback({
      type: result.success ? 'success' : 'error',
      message: result.message,
    })

    if (result.success) {
      closeEditPanel()
      void fetchRecords(filters, { page, pageSize })
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const fromItem = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const toItem = totalCount === 0 ? 0 : Math.min(page * pageSize, totalCount)
  const averageWorkMinutes = completedWorkCount === 0 ? 0 : Math.floor(totalWorkMinutes / completedWorkCount)

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">직원 근태 기록 서비스</h1>
        <p className="text-sm text-slate-500 sm:text-base">출퇴근 기록과 일자별 조회를 한 화면에서 관리하세요.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>출퇴근 기록</CardTitle>
          <CardDescription>직원 이름을 입력하고 출근/퇴근 버튼을 눌러 기록하세요.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <Input
              value={employeeName}
              onChange={(event) => setEmployeeName(event.target.value)}
              placeholder="직원 이름 입력"
            />
            <div className="grid grid-cols-2 gap-3 sm:contents">
              <Button
                variant="success"
                className="w-full sm:w-auto"
                onClick={() => void handleClockIn()}
                disabled={isSubmitting}
              >
                <LogIn className="h-4 w-4" />
                출근하기
              </Button>
              <Button
                variant="warning"
                className="w-full sm:w-auto"
                onClick={() => void handleClockOut()}
                disabled={isSubmitting}
              >
                <LogOut className="h-4 w-4" />
                퇴근하기
              </Button>
            </div>
          </div>
          {feedback && (
            <p
              className={
                feedback.type === 'success'
                  ? 'rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700'
                  : 'rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700'
              }
            >
              {feedback.message}
            </p>
          )}
          {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">조회 오류: {error}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>사장님 비밀번호 관리</CardTitle>
          <CardDescription>
            비밀번호 생성 버튼으로 원하는 비밀번호로 변경하고, 시간 수정 시 매번 검증합니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => setShowPasswordManager((prev) => !prev)}>
            비밀번호 생성
          </Button>

          {showPasswordManager && (
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
              <Input
                type="password"
                value={currentPasswordInput}
                onChange={(event) => setCurrentPasswordInput(event.target.value)}
                placeholder="현재(초기) 비밀번호"
              />
              <Input
                type="password"
                value={nextPasswordInput}
                onChange={(event) => setNextPasswordInput(event.target.value)}
                placeholder="새 비밀번호"
              />
              <Input
                type="password"
                value={nextPasswordConfirmInput}
                onChange={(event) => setNextPasswordConfirmInput(event.target.value)}
                placeholder="새 비밀번호 확인"
              />
              <div className="sm:col-span-3">
                <Button
                  variant="default"
                  className="w-full sm:w-auto"
                  onClick={() => void handleChangeOwnerPassword()}
                  disabled={isOwnerActionLoading}
                >
                  비밀번호 저장
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>기록 조회</CardTitle>
          <CardDescription>날짜와 직원명을 조합해서 필요한 근태 기록만 빠르게 확인할 수 있습니다.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 sm:items-end">
          <DateRangePicker
            value={dateRange}
            onChange={(nextRange) => {
              setDateRange(nextRange)
              setPage(1)
            }}
          />
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              className="pl-9"
              value={searchName}
              onChange={(event) => {
                setSearchName(event.target.value)
                setPage(1)
              }}
              placeholder="직원명으로 검색"
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button className="w-full sm:w-auto" onClick={() => void handleSearchRecords()}>
              검색
            </Button>
            <Button variant="outline" className="w-full sm:w-auto" onClick={resetFilters}>
              검색 조건 초기화
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>근태 기록 테이블</CardTitle>
          <CardDescription>검색 조건이 바뀔 때마다 최신 데이터를 자동으로 반영합니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <p className="text-xs text-slate-500">누적 근로시간</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{formatMinutesToKorean(totalWorkMinutes)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <p className="text-xs text-slate-500">완료된 근무 기록</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{completedWorkCount}건</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <p className="text-xs text-slate-500">평균 근로시간</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{formatMinutesToKorean(averageWorkMinutes)}</p>
            </div>
          </div>

          <AttendanceTable records={records} isLoading={isLoading} onEditRecord={openEditPanel} />

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500 sm:text-sm">
              총 {totalCount}건 중 {fromItem}-{toItem}건 표시
            </p>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="flex items-center gap-2 text-xs text-slate-600 sm:text-sm">
                페이지 크기
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value))
                    setPage(1)
                  }}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-slate-200"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </label>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={page <= 1 || isLoading}
                >
                  <ChevronLeft className="h-4 w-4" />
                  이전
                </Button>
                <span className="min-w-20 text-center text-xs text-slate-600 sm:text-sm">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={page >= totalPages || isLoading}
                >
                  다음
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={closeEditPanel}
            aria-label="시간 수정 모달 닫기"
          />
          <div className="relative z-10 w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <h3 className="text-lg font-semibold text-slate-900">출퇴근 시간 수정</h3>
            <p className="mt-1 text-sm text-slate-500">
              대상: {editTarget.employee_name} ({editTarget.date})
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Input
                type="datetime-local"
                value={editClockInValue}
                onChange={(event) => setEditClockInValue(event.target.value)}
              />
              <Input
                type="datetime-local"
                value={editClockOutValue}
                onChange={(event) => setEditClockOutValue(event.target.value)}
              />
            </div>

            <div className="mt-3">
              <Input
                type="password"
                value={editPassword}
                onChange={(event) => setEditPassword(event.target.value)}
                placeholder="사장님 비밀번호 입력"
              />
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" className="w-full sm:w-auto" onClick={closeEditPanel}>
                취소
              </Button>
              <Button className="w-full sm:w-auto" onClick={() => void handleSaveEditedTime()} disabled={isOwnerActionLoading}>
                수정 저장
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

export default App
