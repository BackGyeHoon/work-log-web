import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { CalendarDays } from 'lucide-react'
import { type DateRange, DayPicker } from 'react-day-picker'

import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { cn } from '../lib/utils'

type DateRangePickerProps = {
  value?: DateRange
  onChange: (next?: DateRange) => void
}

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="w-full justify-start gap-3 text-left font-medium">
          <CalendarDays className="h-4 w-4 text-slate-500" />
          {value?.from ? (
            value.to ? (
              <>
                {format(value.from, 'yyyy.MM.dd')} - {format(value.to, 'yyyy.MM.dd')}
              </>
            ) : (
              format(value.from, 'yyyy.MM.dd')
            )
          ) : (
            <span className="text-slate-500">조회 기간 선택</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-2rem)] p-0 sm:w-auto" align="start">
        <DayPicker
          mode="range"
          selected={value}
          onSelect={onChange}
          locale={ko}
          className={cn('p-3')}
          defaultMonth={value?.from}
          numberOfMonths={1}
        />
      </PopoverContent>
    </Popover>
  )
}
