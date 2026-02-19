import { format } from 'date-fns'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import type { AttendanceRecord } from '../types/attendance'

type AttendanceTableProps = {
  records: AttendanceRecord[]
  isLoading: boolean
  onEditRecord: (record: AttendanceRecord) => void
}

function formatDateTime(value: string | null) {
  if (!value) return '-'
  return format(new Date(value), 'yyyy-MM-dd HH:mm:ss')
}

function formatWorkDuration(clockIn: string | null, clockOut: string | null) {
  if (!clockIn) return '-'
  if (!clockOut) return '근무 중'

  const diffMs = new Date(clockOut).getTime() - new Date(clockIn).getTime()
  if (diffMs <= 0) return '-'

  const totalMinutes = Math.floor(diffMs / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) return `${minutes}분`
  if (minutes === 0) return `${hours}시간`
  return `${hours}시간 ${minutes}분`
}

export function AttendanceTable({ records, isLoading, onEditRecord }: AttendanceTableProps) {
  if (isLoading) {
    return <p className="py-10 text-center text-sm text-slate-500">기록을 불러오는 중입니다...</p>
  }

  if (records.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-500">조건에 맞는 근태 기록이 없습니다.</p>
  }

  return (
    <div className="space-y-3">
      <div className="space-y-3 md:hidden">
        {records.map((record) => (
          <article key={record.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">{record.employee_name}</h3>
              <span className="text-xs text-slate-500">{record.date}</span>
            </div>
            <dl className="grid grid-cols-2 gap-y-2 text-xs">
              <dt className="text-slate-500">출근시간</dt>
              <dd className="text-right text-slate-700">{formatDateTime(record.clock_in_time)}</dd>
              <dt className="text-slate-500">퇴근시간</dt>
              <dd className="text-right text-slate-700">{formatDateTime(record.clock_out_time)}</dd>
              <dt className="text-slate-500">근로시간</dt>
              <dd className="text-right font-medium text-slate-800">
                {formatWorkDuration(record.clock_in_time, record.clock_out_time)}
              </dd>
              <dt className="text-slate-500">생성시간</dt>
              <dd className="text-right text-slate-700">{formatDateTime(record.created_at)}</dd>
            </dl>
            <button
              type="button"
              onClick={() => onEditRecord(record)}
              className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
            >
              출퇴근 시간 수정
            </button>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>직원명</TableHead>
              <TableHead>근무일자</TableHead>
              <TableHead>출근시간</TableHead>
              <TableHead>퇴근시간</TableHead>
              <TableHead>근로시간</TableHead>
              <TableHead>생성시간</TableHead>
              <TableHead>관리</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((record) => (
              <TableRow key={record.id}>
                <TableCell className="font-medium text-slate-900">{record.employee_name}</TableCell>
                <TableCell>{record.date}</TableCell>
                <TableCell>{formatDateTime(record.clock_in_time)}</TableCell>
                <TableCell>{formatDateTime(record.clock_out_time)}</TableCell>
                <TableCell className="font-medium text-slate-800">
                  {formatWorkDuration(record.clock_in_time, record.clock_out_time)}
                </TableCell>
                <TableCell>{formatDateTime(record.created_at)}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => onEditRecord(record)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    시간 수정
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
