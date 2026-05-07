// 事件类型
export interface CalendarEvent {
  id: string
  title: string
  description?: string
  date: string // YYYY-MM-DD
  isAllDay: boolean
  startTime?: string // HH:mm
  endTime?: string // HH:mm
  reminder?: number // 提醒时间（分钟），0 表示不提醒
  createdAt: string
  updatedAt: string
}

// 任务类型
export interface Task {
  id: string
  title: string
  dueDate?: string // YYYY-MM-DD
  completed: boolean
  createdAt: string
  updatedAt: string
}

// 设置类型
export interface Settings {
  theme: 'light' | 'dark' | 'system'
  language: 'zh-CN' | 'en'
}

// 应用数据
export interface AppData {
  events: CalendarEvent[]
  tasks: Task[]
  settings: Settings
}
