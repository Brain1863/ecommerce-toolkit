import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CalendarEvent, Task, Settings } from '../types'
import { v4 as uuidv4 } from 'uuid'

interface AppState {
  // 数据
  events: CalendarEvent[]
  tasks: Task[]
  settings: Settings
  theme: 'light' | 'dark'

  // 选中日期
  selectedDate: string

  // 当前视图月份
  currentMonth: Date

  // Actions - 事件
  addEvent: (event: Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => void
  deleteEvent: (id: string) => void

  // Actions - 任务
  addTask: (task: Omit<Task, 'id' | 'completed' | 'createdAt' | 'updatedAt'>) => void
  updateTask: (id: string, updates: Partial<Task>) => void
  deleteTask: (id: string) => void
  toggleTask: (id: string) => void

  // Actions - 设置
  updateSettings: (settings: Partial<Settings>) => void
  setTheme: (theme: 'light' | 'dark') => void

  // Actions - 视图
  setSelectedDate: (date: string) => void
  setCurrentMonth: (date: Date) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // 初始状态
      events: [],
      tasks: [],
      settings: {
        theme: 'system',
        language: 'zh-CN'
      },
      theme: 'light',
      selectedDate: new Date().toISOString().split('T')[0],
      currentMonth: new Date(),

      // 事件 Actions
      addEvent: (event) => {
        const now = new Date().toISOString()
        const newEvent: CalendarEvent = {
          ...event,
          id: uuidv4(),
          createdAt: now,
          updatedAt: now
        }
        set((state) => ({ events: [...state.events, newEvent] }))
      },

      updateEvent: (id, updates) => {
        set((state) => ({
          events: state.events.map((e) =>
            e.id === id ? { ...e, ...updates, updatedAt: new Date().toISOString() } : e
          )
        }))
      },

      deleteEvent: (id) => {
        set((state) => ({ events: state.events.filter((e) => e.id !== id) }))
      },

      // 任务 Actions
      addTask: (task) => {
        const now = new Date().toISOString()
        const newTask: Task = {
          ...task,
          id: uuidv4(),
          completed: false,
          createdAt: now,
          updatedAt: now
        }
        set((state) => ({ tasks: [...state.tasks, newTask] }))
      },

      updateTask: (id, updates) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, ...updates, updatedAt: new Date().toISOString() } : t
          )
        }))
      },

      deleteTask: (id) => {
        set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) }))
      },

      toggleTask: (id) => {
        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === id ? { ...t, completed: !t.completed, updatedAt: new Date().toISOString() } : t
          )
        }))
      },

      // 设置 Actions
      updateSettings: (newSettings) => {
        set((state) => ({ settings: { ...state.settings, ...newSettings } }))
      },

      setTheme: (theme) => set({ theme }),

      // 视图 Actions
      setSelectedDate: (date) => set({ selectedDate: date }),
      setCurrentMonth: (date) => set({ currentMonth: date }),
    }),
    {
      name: 'timemaster-storage',
      onRehydrateStorage: () => (state) => {
        // 初始化主题
        if (state) {
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
          const theme = state.settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : state.settings.theme
          state.setTheme(theme)
        }
      }
    }
  )
)
