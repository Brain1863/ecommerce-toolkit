import { useState, useMemo } from 'react'
import { useAppStore } from '../store'
import { format } from 'date-fns'
import { zhCN, enUS } from 'date-fns/locale'
import './TaskList.css'

export default function TaskList() {
  const { tasks, addTask, toggleTask, deleteTask, selectedDate, settings } = useAppStore()
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [showAll, setShowAll] = useState(false)

  const locale = settings.language === 'zh-CN' ? zhCN : enUS

  const filteredTasks = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd')

    if (showAll) {
      return [...tasks].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1
        if (!a.dueDate) return 1
        if (!b.dueDate) return -1
        return a.dueDate.localeCompare(b.dueDate)
      })
    } else {
      return tasks
        .filter(t => !t.completed && (t.dueDate === today || t.dueDate === selectedDate || !t.dueDate))
        .sort((a, b) => {
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return a.dueDate.localeCompare(b.dueDate)
        })
    }
  }, [tasks, showAll, selectedDate])

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    addTask({ title: newTaskTitle.trim(), dueDate: selectedDate })
    setNewTaskTitle('')
  }

  return (
    <div className="task-list">
      <div className="task-header">
        <h2 className="task-title">
          {settings.language === 'zh-CN' ? '待办事项' : 'Tasks'}
        </h2>
        <button
          className={`filter-btn ${showAll ? 'active' : ''}`}
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? (settings.language === 'zh-CN' ? '全部' : 'All') : (settings.language === 'zh-CN' ? '今日' : 'Today')}
        </button>
      </div>

      <form onSubmit={handleAddTask} className="task-input-form">
        <input
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder={settings.language === 'zh-CN' ? '添加新任务...' : 'Add new task...'}
          className="task-input"
        />
      </form>

      <div className="task-items">
        {filteredTasks.length === 0 ? (
          <div className="task-empty">
            {settings.language === 'zh-CN' ? '暂无任务' : 'No tasks'}
          </div>
        ) : (
          filteredTasks.map(task => (
            <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
              <button className="task-checkbox" onClick={() => toggleTask(task.id)}>
                {task.completed && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                )}
              </button>
              <span className="task-text">{task.title}</span>
              {task.dueDate && (
                <span className="task-date">{format(new Date(task.dueDate), 'MM/dd', { locale })}</span>
              )}
              <button className="task-delete" onClick={() => deleteTask(task.id)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      <div className="task-footer">
        <button className="settings-btn" onClick={() => window.dispatchEvent(new CustomEvent('openSettings'))}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </div>
  )
}
