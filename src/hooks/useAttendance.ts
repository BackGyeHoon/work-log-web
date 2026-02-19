import { useCallback, useState } from 'react'
import { format } from 'date-fns'

import { supabase } from '../lib/supabaseClient'
import type { AttendanceFilters, AttendanceRecord } from '../types/attendance'

type ClockActionResult = {
  success: boolean
  message: string
}

type OwnerActionResult = {
  success: boolean
  message: string
}

type PaginationOptions = {
  page: number
  pageSize: number
}

export function useAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [totalWorkMinutes, setTotalWorkMinutes] = useState(0)
  const [completedWorkCount, setCompletedWorkCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchRecords = useCallback(async (filters: AttendanceFilters, pagination: PaginationOptions) => {
    setIsLoading(true)
    setError(null)

    const safePage = Math.max(1, pagination.page)
    const safePageSize = Math.max(1, pagination.pageSize)
    const from = (safePage - 1) * safePageSize
    const to = from + safePageSize - 1

    let pageQuery = supabase
      .from('attendance_records')
      .select('*', { count: 'exact' })
      .order('date', { ascending: false })
      .order('clock_in_time', { ascending: false, nullsFirst: false })
      .range(from, to)

    if (filters.employeeName.trim()) {
      pageQuery = pageQuery.ilike('employee_name', `%${filters.employeeName.trim()}%`)
    }

    if (filters.fromDate) {
      pageQuery = pageQuery.gte('date', format(filters.fromDate, 'yyyy-MM-dd'))
    }

    if (filters.toDate) {
      pageQuery = pageQuery.lte('date', format(filters.toDate, 'yyyy-MM-dd'))
    }

    let summaryQuery = supabase.from('attendance_records').select('clock_in_time, clock_out_time')

    if (filters.employeeName.trim()) {
      summaryQuery = summaryQuery.ilike('employee_name', `%${filters.employeeName.trim()}%`)
    }

    if (filters.fromDate) {
      summaryQuery = summaryQuery.gte('date', format(filters.fromDate, 'yyyy-MM-dd'))
    }

    if (filters.toDate) {
      summaryQuery = summaryQuery.lte('date', format(filters.toDate, 'yyyy-MM-dd'))
    }

    const [{ data, error: fetchError, count }, { data: summaryData, error: summaryError }] = await Promise.all([
      pageQuery,
      summaryQuery,
    ])

    if (fetchError) {
      setError(fetchError.message)
      setRecords([])
      setTotalCount(0)
      setTotalWorkMinutes(0)
      setCompletedWorkCount(0)
      setIsLoading(false)
      return
    }

    if (summaryError) {
      setError(summaryError.message)
      setTotalWorkMinutes(0)
      setCompletedWorkCount(0)
    } else {
      let sumMinutes = 0
      let doneCount = 0

      for (const item of summaryData ?? []) {
        if (!item.clock_in_time || !item.clock_out_time) {
          continue
        }

        const diffMs = new Date(item.clock_out_time).getTime() - new Date(item.clock_in_time).getTime()
        if (diffMs <= 0) {
          continue
        }

        sumMinutes += Math.floor(diffMs / 60000)
        doneCount += 1
      }

      setTotalWorkMinutes(sumMinutes)
      setCompletedWorkCount(doneCount)
    }

    setRecords(data as AttendanceRecord[])
    setTotalCount(count ?? 0)
    setIsLoading(false)
  }, [])

  const clockIn = useCallback(async (employeeName: string): Promise<ClockActionResult> => {
    const sanitizedName = employeeName.trim()

    if (!sanitizedName) {
      return { success: false, message: '직원 이름을 입력해 주세요.' }
    }

    setIsSubmitting(true)
    setError(null)

    const today = format(new Date(), 'yyyy-MM-dd')
    const now = new Date().toISOString()

    const { error: insertError } = await supabase.from('attendance_records').insert({
      employee_name: sanitizedName,
      date: today,
      clock_in_time: now,
    })

    setIsSubmitting(false)

    if (insertError) {
      setError(insertError.message)
      return { success: false, message: '출근 기록 저장에 실패했습니다.' }
    }

    return { success: true, message: `${sanitizedName} 님의 출근이 기록되었습니다.` }
  }, [])

  const clockOut = useCallback(async (employeeName: string): Promise<ClockActionResult> => {
    const sanitizedName = employeeName.trim()

    if (!sanitizedName) {
      return { success: false, message: '직원 이름을 입력해 주세요.' }
    }

    setIsSubmitting(true)
    setError(null)

    const today = format(new Date(), 'yyyy-MM-dd')
    const now = new Date().toISOString()

    const { data: todayRecord, error: findError } = await supabase
      .from('attendance_records')
      .select('id')
      .eq('employee_name', sanitizedName)
      .eq('date', today)
      .is('clock_out_time', null)
      .order('clock_in_time', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (findError) {
      setIsSubmitting(false)
      setError(findError.message)
      return { success: false, message: '퇴근 대상 조회에 실패했습니다.' }
    }

    if (!todayRecord) {
      setIsSubmitting(false)
      return { success: false, message: '당일 출근 기록이 없어 퇴근 처리할 수 없습니다.' }
    }

    const { error: updateError } = await supabase
      .from('attendance_records')
      .update({ clock_out_time: now })
      .eq('id', todayRecord.id)

    setIsSubmitting(false)

    if (updateError) {
      setError(updateError.message)
      return { success: false, message: '퇴근 기록 업데이트에 실패했습니다.' }
    }

    return { success: true, message: `${sanitizedName} 님의 퇴근이 기록되었습니다.` }
  }, [])

  const verifyOwnerPassword = useCallback(async (password: string) => {
    const { data, error: passwordError } = await supabase
      .from('owner_passwords')
      .select('password')
      .eq('id', 1)
      .single()

    if (passwordError) {
      return { success: false, message: '사장님 비밀번호 조회에 실패했습니다.' }
    }

    if (data.password !== password) {
      return { success: false, message: '비밀번호가 올바르지 않습니다.' }
    }

    return { success: true, message: '비밀번호 검증 성공' }
  }, [])

  const changeOwnerPassword = useCallback(
    async (currentPassword: string, nextPassword: string): Promise<OwnerActionResult> => {
      const verified = await verifyOwnerPassword(currentPassword)
      if (!verified.success) {
        return verified
      }

      const { error: updateError } = await supabase
        .from('owner_passwords')
        .update({ password: nextPassword, updated_at: new Date().toISOString() })
        .eq('id', 1)

      if (updateError) {
        return { success: false, message: '비밀번호 변경에 실패했습니다.' }
      }

      return { success: true, message: '사장님 비밀번호가 변경되었습니다.' }
    },
    [verifyOwnerPassword]
  )

  const updateAttendanceTimes = useCallback(
    async (params: {
      recordId: string
      clockInTime: string | null
      clockOutTime: string | null
      ownerPassword: string
      currentDate: string
    }): Promise<OwnerActionResult> => {
      const { recordId, clockInTime, clockOutTime, ownerPassword, currentDate } = params

      const verified = await verifyOwnerPassword(ownerPassword)
      if (!verified.success) {
        return verified
      }

      if (clockInTime && clockOutTime) {
        const diffMs = new Date(clockOutTime).getTime() - new Date(clockInTime).getTime()
        if (diffMs <= 0) {
          return { success: false, message: '퇴근 시간은 출근 시간보다 늦어야 합니다.' }
        }
      }

      const nextDate = clockInTime ? format(new Date(clockInTime), 'yyyy-MM-dd') : currentDate

      const { error: updateError } = await supabase
        .from('attendance_records')
        .update({
          date: nextDate,
          clock_in_time: clockInTime,
          clock_out_time: clockOutTime,
        })
        .eq('id', recordId)

      if (updateError) {
        return { success: false, message: '출퇴근 시간 수정에 실패했습니다.' }
      }

      return { success: true, message: '출퇴근 시간이 수정되었습니다.' }
    },
    [verifyOwnerPassword]
  )

  return {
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
  }
}
