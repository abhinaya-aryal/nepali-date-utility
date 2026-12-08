import { useCallback, useMemo, useState } from "react";
import type { BSDate } from "../../core/types";
import {
  MIN_BS_YEAR,
  MAX_BS_YEAR,
  getDaysInMonth,
} from "../../core/calendar-data";
import { getFirstDayOfMonth, todayBS } from "../../core/converter";
import {
  isAfter,
  isBefore,
  isDateInRange,
  isSameDay,
  isValidBSDate,
} from "../../core/compare";
import { addMonths } from "../../core/math";
import type {
  CalendarDay,
  UseCalendarOptions,
  UseCalendarReturn,
} from "../types";

function clampDateToRange(
  date: BSDate,
  minDate?: BSDate,
  maxDate?: BSDate,
): BSDate {
  if (minDate && isValidBSDate(minDate) && isBefore(date, minDate)) {
    return minDate;
  }
  if (maxDate && isValidBSDate(maxDate) && isAfter(date, maxDate)) {
    return maxDate;
  }
  return date;
}

export function useCalendar(
  options: UseCalendarOptions = {},
): UseCalendarReturn {
  const {
    value,
    viewDate: controlledViewDate,
    defaultViewDate,
    onViewDateChange,
    minDate,
    maxDate,
    onSelect,
  } = options;

  const today = useMemo(() => todayBS(), []);

  const [internalViewDate, setInternalViewDate] = useState<BSDate>(() => {
    if (controlledViewDate && isValidBSDate(controlledViewDate)) {
      return controlledViewDate;
    }
    if (value && isValidBSDate(value)) {
      return value;
    }
    if (defaultViewDate && isValidBSDate(defaultViewDate)) {
      return defaultViewDate;
    }
    return clampDateToRange(today, minDate, maxDate);
  });

  const viewDate = controlledViewDate ?? internalViewDate;

  const setViewDate = useCallback(
    (next: BSDate) => {
      if (!controlledViewDate) {
        setInternalViewDate(next);
      }
      onViewDateChange?.(next);
    },
    [controlledViewDate, onViewDateChange],
  );

  const minYear =
    minDate && isValidBSDate(minDate)
      ? Math.max(MIN_BS_YEAR, minDate.year)
      : MIN_BS_YEAR;
  const minMonth = minDate && isValidBSDate(minDate) ? minDate.month : 1;
  const maxYear =
    maxDate && isValidBSDate(maxDate)
      ? Math.min(MAX_BS_YEAR, maxDate.year)
      : MAX_BS_YEAR;
  const maxMonth = maxDate && isValidBSDate(maxDate) ? maxDate.month : 12;

  const canGoPrev =
    viewDate.year > minYear ||
    (viewDate.year === minYear && viewDate.month > minMonth);
  const canGoNext =
    viewDate.year < maxYear ||
    (viewDate.year === maxYear && viewDate.month < maxMonth);

  const goToPrevMonth = useCallback(() => {
    if (!canGoPrev) return;
    setViewDate(addMonths(viewDate, -1));
  }, [canGoPrev, setViewDate, viewDate]);

  const goToNextMonth = useCallback(() => {
    if (!canGoNext) return;
    setViewDate(addMonths(viewDate, 1));
  }, [canGoNext, setViewDate, viewDate]);

  const selectMonth = useCallback(
    (month: number) => {
      const maxDay = getDaysInMonth(viewDate.year, month);
      setViewDate({
        year: viewDate.year,
        month,
        day: Math.min(viewDate.day, maxDay),
      });
    },
    [setViewDate, viewDate],
  );

  const selectYear = useCallback(
    (year: number) => {
      let month = viewDate.month;
      if (year === minYear && month < minMonth) month = minMonth;
      if (year === maxYear && month > maxMonth) month = maxMonth;
      const maxDay = getDaysInMonth(year, month);
      setViewDate({
        year,
        month,
        day: Math.min(viewDate.day, maxDay),
      });
    },
    [setViewDate, viewDate, minYear, minMonth, maxYear, maxMonth],
  );

  const selectDate = useCallback(
    (date: BSDate) => {
      if (!isDateInRange(date, minDate, maxDate)) return;
      onSelect?.(date);
    },
    [minDate, maxDate, onSelect],
  );

  const weeks = useMemo(() => {
    const firstDay = getFirstDayOfMonth(viewDate.year, viewDate.month);
    const daysInMonth = getDaysInMonth(viewDate.year, viewDate.month);
    const totalCells = 42; // Always 6 week rows so calendar height never shifts between months

    const rows: (CalendarDay | null)[][] = [];
    for (let i = 0; i < totalCells; i += 7) {
      const row: (CalendarDay | null)[] = [];
      for (let j = 0; j < 7; j++) {
        const dayNum = i + j - firstDay + 1;
        if (dayNum < 1) {
          const prevYear =
            viewDate.month === 1 ? viewDate.year - 1 : viewDate.year;
          const prevMonth = viewDate.month === 1 ? 12 : viewDate.month - 1;
          if (prevYear < MIN_BS_YEAR) {
            row.push(null);
          } else {
            const prevDays = getDaysInMonth(prevYear, prevMonth);
            const date: BSDate = {
              year: prevYear,
              month: prevMonth,
              day: prevDays + dayNum,
            };
            row.push({
              date,
              isSelected: false,
              isToday: isSameDay(date, today),
              isDisabled: true,
              isOutsideMonth: true,
            });
          }
        } else if (dayNum > daysInMonth) {
          const nextYear =
            viewDate.month === 12 ? viewDate.year + 1 : viewDate.year;
          const nextMonth = viewDate.month === 12 ? 1 : viewDate.month + 1;
          if (nextYear > MAX_BS_YEAR) {
            row.push(null);
          } else {
            const date: BSDate = {
              year: nextYear,
              month: nextMonth,
              day: dayNum - daysInMonth,
            };
            row.push({
              date,
              isSelected: false,
              isToday: isSameDay(date, today),
              isDisabled: true,
              isOutsideMonth: true,
            });
          }
        } else {
          const date: BSDate = {
            year: viewDate.year,
            month: viewDate.month,
            day: dayNum,
          };
          row.push({
            date,
            isSelected: Boolean(value && isSameDay(value, date)),
            isToday: isSameDay(date, today),
            isDisabled: !isDateInRange(date, minDate, maxDate),
            isOutsideMonth: false,
          });
        }
      }
      rows.push(row);
    }

    return rows;
  }, [viewDate.year, viewDate.month, value, today, minDate, maxDate]);

  return {
    viewDate,
    setViewDate,
    weeks,
    canGoPrev,
    canGoNext,
    goToPrevMonth,
    goToNextMonth,
    selectMonth,
    selectYear,
    selectDate,
    today,
  };
}
