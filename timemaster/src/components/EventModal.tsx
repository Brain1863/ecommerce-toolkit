import { useState, useEffect } from 'react'
import { useAppStore } from '../store'
import './EventModal.css'

export default function EventModal() {
  const { events, selectedDate, addEvent, updateEvent, deleteEvent, settings } = useAppStore()

  const [isOpen, setIsOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<string | null>(null)
  const [showEventList, setShowEventList] = useState(true)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isAllDay, setIsAllDay] = useState(true)
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [reminder, setReminder] = useState(15)

  const dayEvents = events.filter(e => e.date === selectedDate)

  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true)
      setShowEventList(true)
      resetForm()
    }
    window.addEventListener('openEventModal', handleOpen)
    return () => window.removeEventListener('openEventModal', handleOpen)
  }, [])

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setIsAllDay(true)
    setStartTime('09:00')
    setEndTime('10:00')
    setReminder(15)
    setEditingEvent(null)
  }

  const handleClose = () => {
    setIsOpen(false)
    setShowEventList(true)
    resetForm()
  }

  const handleCreate = () => {
    if (!title.trim()) return
    addEvent({
      title: title.trim(),
      description: description.trim() || undefined,
      date: selectedDate,
      isAllDay,
      startTime: isAllDay ? undefined : startTime,
      endTime: isAllDay ? undefined : endTime,
      reminder: reminder > 0 ? reminder : undefined
    })
    handleClose()
  }

  const handleEdit = (eventId: string) => {
    const event = events.find(e => e.id === eventId)
    if (!event) return
    setEditingEvent(eventId)
    setTitle(event.title)
    setDescription(event.description || '')
    setIsAllDay(event.isAllDay)
    setStartTime(event.startTime || '09:00')
    setEndTime(event.endTime || '10:00')
    setReminder(event.reminder || 15)
    setShowEventList(false)
  }

  const handleUpdate = () => {
    if (!title.trim() || !editingEvent) return
    updateEvent(editingEvent, {
      title: title.trim(),
      description: description.trim() || undefined,
      isAllDay,
      startTime: isAllDay ? undefined : startTime,
      endTime: isAllDay ? undefined : endTime,
      reminder: reminder > 0 ? reminder : undefined
    })
    handleClose()
  }

  const handleDelete = () => {
    if (!editingEvent) return
    deleteEvent(editingEvent)
    handleClose()
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            {showEventList
              ? (settings.language === 'zh-CN' ? '事件' : 'Events')
              : editingEvent
                ? (settings.language === 'zh-CN' ? '编辑事件' : 'Edit Event')
                : (settings.language === 'zh-CN' ? '新建事件' : 'New Event')}
          </h2>
          <button className="modal-close" onClick={handleClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {showEventList ? (
          <div className="event-list-view">
            <p className="selected-date">{selectedDate}</p>
            {dayEvents.length === 0 ? (
              <p className="no-events">
                {settings.language === 'zh-CN' ? '暂无事件，点击下方按钮添加' : 'No events'}
              </p>
            ) : (
              <div className="event-list">
                {dayEvents.map(event => (
                  <div key={event.id} className="event-list-item" onClick={() => handleEdit(event.id)}>
                    <div className="event-list-dot" />
                    <div className="event-list-info">
                      <span className="event-list-title">{event.title}</span>
                      <span className="event-list-time">
                        {event.isAllDay
                          ? (settings.language === 'zh-CN' ? '全天' : 'All day')
                          : `${event.startTime} - ${event.endTime}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button className="add-event-btn" onClick={() => setShowEventList(false)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {settings.language === 'zh-CN' ? '添加事件' : 'Add Event'}
            </button>
          </div>
        ) : (
          <div className="event-form">
            <div className="form-group">
              <label>{settings.language === 'zh-CN' ? '标题' : 'Title'}</label>
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus />
            </div>
            <div className="form-group">
              <label>{settings.language === 'zh-CN' ? '描述' : 'Description'}</label>
              <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} />
            </div>
            <div className="form-group">
              <label className="checkbox-label">
                <input type="checkbox" checked={isAllDay} onChange={e => setIsAllDay(e.target.checked)} />
                <span>{settings.language === 'zh-CN' ? '全天事件' : 'All day'}</span>
              </label>
            </div>
            {!isAllDay && (
              <div className="form-row">
                <div className="form-group">
                  <label>{settings.language === 'zh-CN' ? '开始' : 'Start'}</label>
                  <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>{settings.language === 'zh-CN' ? '结束' : 'End'}</label>
                  <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
                </div>
              </div>
            )}
            <div className="form-group">
              <label>{settings.language === 'zh-CN' ? '提醒' : 'Reminder'}</label>
              <select value={reminder} onChange={e => setReminder(Number(e.target.value))}>
                <option value={0}>{settings.language === 'zh-CN' ? '不提醒' : 'None'}</option>
                <option value={5}>{settings.language === 'zh-CN' ? '提前5分钟' : '5 min'}</option>
                <option value={15}>{settings.language === 'zh-CN' ? '提前15分钟' : '15 min'}</option>
                <option value={30}>{settings.language === 'zh-CN' ? '提前30分钟' : '30 min'}</option>
              </select>
            </div>
            <div className="form-actions">
              {editingEvent && <button className="delete-btn" onClick={handleDelete}>Delete</button>}
              <button className="cancel-btn" onClick={handleClose}>Cancel</button>
              <button className="save-btn" onClick={editingEvent ? handleUpdate : handleCreate} disabled={!title.trim()}>
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
