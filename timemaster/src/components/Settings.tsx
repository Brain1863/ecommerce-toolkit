import { useState, useEffect } from 'react'
import { useAppStore } from '../store'
import { parseICSEvents, generateICS } from '../utils/ical'
import './Settings.css'

export default function Settings() {
  const { settings, updateSettings, setTheme, events, tasks } = useAppStore()
  const [isOpen, setIsOpen] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const handleOpen = () => setIsOpen(true)
    window.addEventListener('openSettings', handleOpen)
    return () => window.removeEventListener('openSettings', handleOpen)
  }, [])

  const handleClose = () => {
    setIsOpen(false)
    setStatus('')
  }

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
    updateSettings({ theme })
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      setTheme(prefersDark ? 'dark' : 'light')
    } else {
      setTheme(theme)
    }
  }

  // 导出 JSON
  const handleExportJSON = () => {
    const data = { events, tasks, settings, exportedAt: new Date().toISOString() }
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `timemaster-backup-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatus(settings.language === 'zh-CN' ? '导出成功！' : 'Export successful!')
  }

  // 导入 JSON
  const handleImportJSON = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      try {
        const text = await file.text()
        const data = JSON.parse(text)

        if (data.events) {
          // 从 store 获取并更新
          const store = useAppStore.getState()
          data.events.forEach((event: any) => store.addEvent(event))
        }
        if (data.tasks) {
          const store = useAppStore.getState()
          data.tasks.forEach((task: any) => store.addTask(task))
        }

        setStatus(settings.language === 'zh-CN' ? '导入成功！' : 'Import successful!')
      } catch {
        setStatus(settings.language === 'zh-CN' ? '导入失败' : 'Import failed')
      }
    }
    input.click()
  }

  // 导入 iCal
  const handleImportICS = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.ics'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      try {
        const text = await file.text()
        const parsedEvents = parseICSEvents(text)

        if (parsedEvents.length === 0) {
          setStatus(settings.language === 'zh-CN' ? '未找到事件' : 'No events found')
          return
        }

        const store = useAppStore.getState()
        parsedEvents.forEach((event) => store.addEvent(event))

        setStatus(settings.language === 'zh-CN'
          ? `成功导入 ${parsedEvents.length} 个事件！`
          : `Successfully imported ${parsedEvents.length} events!`)
      } catch {
        setStatus(settings.language === 'zh-CN' ? '导入失败' : 'Import failed')
      }
    }
    input.click()
  }

  // 导出 iCal
  const handleExportICS = () => {
    const ics = generateICS(events.map(e => ({
      title: e.title,
      description: e.description,
      date: e.date,
      isAllDay: e.isAllDay,
      startTime: e.startTime,
      endTime: e.endTime
    })))

    const blob = new Blob([ics], { type: 'text/calendar' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `timemaster-calendar-${new Date().toISOString().split('T')[0]}.ics`
    a.click()
    URL.revokeObjectURL(url)
    setStatus(settings.language === 'zh-CN' ? '日历导出成功！' : 'Calendar export successful!')
  }

  if (!isOpen) return null

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="settings-modal" onClick={e => e.stopPropagation()}>
        <div className="settings-header">
          <h2>{settings.language === 'zh-CN' ? '设置' : 'Settings'}</h2>
          <button className="modal-close" onClick={handleClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="settings-content">
          {/* 外观设置 */}
          <div className="settings-section">
            <h3>{settings.language === 'zh-CN' ? '外观' : 'Appearance'}</h3>
            <div className="setting-item">
              <label>{settings.language === 'zh-CN' ? '主题' : 'Theme'}</label>
              <div className="theme-options">
                {(['light', 'dark', 'system'] as const).map(t => (
                  <button
                    key={t}
                    className={`theme-btn ${settings.theme === t ? 'active' : ''}`}
                    onClick={() => handleThemeChange(t)}
                  >
                    {t === 'light' ? (settings.language === 'zh-CN' ? '浅色' : 'Light') :
                     t === 'dark' ? (settings.language === 'zh-CN' ? '深色' : 'Dark') :
                     (settings.language === 'zh-CN' ? '系统' : 'System')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 语言设置 */}
          <div className="settings-section">
            <h3>{settings.language === 'zh-CN' ? '语言' : 'Language'}</h3>
            <div className="setting-item">
              <select
                value={settings.language}
                onChange={e => updateSettings({ language: e.target.value as 'zh-CN' | 'en' })}
              >
                <option value="zh-CN">简体中文</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          {/* 数据管理 */}
          <div className="settings-section">
            <h3>{settings.language === 'zh-CN' ? '数据备份' : 'Backup'}</h3>
            <div className="setting-item">
              <div className="data-buttons">
                <button className="data-btn" onClick={handleExportJSON}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  {settings.language === 'zh-CN' ? '导出备份' : 'Export Backup'}
                </button>
                <button className="data-btn" onClick={handleImportJSON}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  {settings.language === 'zh-CN' ? '导入备份' : 'Import Backup'}
                </button>
              </div>
            </div>
          </div>

          {/* 日历导入导出 */}
          <div className="settings-section">
            <h3>{settings.language === 'zh-CN' ? '日历同步 (iCal)' : 'Calendar Sync (iCal)'}</h3>
            <p className="setting-hint">
              {settings.language === 'zh-CN'
                ? '从 Gmail/Outlook 导出日历后导入，或导出日历备份'
                : 'Import from Gmail/Outlook or export calendar backup'}
            </p>
            <div className="setting-item">
              <div className="data-buttons">
                <button className="data-btn" onClick={handleImportICS}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  {settings.language === 'zh-CN' ? '导入 iCal' : 'Import iCal'}
                </button>
                <button className="data-btn" onClick={handleExportICS}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  {settings.language === 'zh-CN' ? '导出日历' : 'Export Calendar'}
                </button>
              </div>
            </div>
          </div>

          {status && <p className="status-message">{status}</p>}
        </div>
      </div>
    </div>
  )
}
