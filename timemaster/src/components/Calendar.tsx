import { useMemo } from 'react'
import { useAppStore } from '../store'
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday
} from 'date-fns'
import { zhCN, enUS } from 'date-fns/locale'
import './Calendar.css'

export default function Calendar() {
  const {
    currentMonth,
    setCurrentMonth,
    selectedDate,
    events,
    setSelectedDate,
    settings
  } = useAppStore()

  const locale = settings.language === 'zh-CN' ? zhCN : enUS

  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 })
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 })
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd })
  }, [currentMonth])

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date(), { weekStartsOn: 0 })
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      return format(day, 'EEE', { locale })
    })
  }, [locale])

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, 'yyyy-MM-dd')
    return events.filter(e => e.date === dateStr)
  }

  return (
    <div className="calendar">
      <div className="calendar-header">
        <h1 className="calendar-title">
          {format(currentMonth, 'MMMM yyyy', { locale })}
        </h1>
        <div className="calendar-nav">
          <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="nav-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button onClick={() => setCurrentMonth(new Date())} className="today-btn">Today</button>
          <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="nav-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="calendar-grid">
        <div className="week-header">
          {weekDays.map(day => (
            <div key={day} className="week-day">{day}</div>
          ))}
        </div>

        <div className="days-grid">
          {days.map(day => {
            const dateEvents = getEventsForDate(day)
            const isCurrentMonth = isSameMonth(day, currentMonth)
            const isSelected = isSameDay(day, new Date(selectedDate))
            const isTodayDate = isToday(day)

            return (
              <div
                key={day.toISOString()}
                className={`day-cell ${!isCurrentMonth ? 'other-month' : ''} ${isSelected ? 'selected' : ''} ${isTodayDate ? 'today' : ''}`}
                onClick={() => setSelectedDate(format(day, 'yyyy-MM-dd'))}
                onDoubleClick={() => {
                  setSelectedDate(format(day, 'yyyy-MM-dd'))
                  window.dispatchEvent(new CustomEvent('openEventModal'))
                }}
              >
                <span className="day-number">{format(day, 'd')}</span>
                {dateEvents.length > 0 && (
                  <div className="event-dots">
                    {dateEvents.slice(0, 3).map((_, i) => (
                      <span key={i} className="event-dot" />
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
