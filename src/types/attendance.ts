export type AttendanceRecord = {
  id: string
  employee_name: string
  date: string
  clock_in_time: string | null
  clock_out_time: string | null
  created_at: string
}

export type AttendanceFilters = {
  employeeName: string
  fromDate?: Date
  toDate?: Date
}
