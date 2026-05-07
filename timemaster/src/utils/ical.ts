// 简单解析 iCal 格式
export function parseICSEvents(icsContent: string) {
  const events: {
    title: string
    description?: string
    date: string
    isAllDay: boolean
    startTime?: string
    endTime?: string
  }[] = []

  // 提取所有 VEVENT 块
  const eventRegex = /BEGIN:VEVENT[\s\S]*?END:VEVENT/g
  const matches = icsContent.match(eventRegex)

  if (!matches) return events

  for (const event of matches) {
    try {
      // 获取标题
      const summaryMatch = event.match(/SUMMARY:(.+)/)
      const title = summaryMatch ? summaryMatch[1].trim() : '无标题'

      // 获取开始时间
      const dtstartMatch = event.match(/DTSTART(?:;[^:]*)?:(.+)/)
      const dtendMatch = event.match(/DTEND(?:;[^:]*)?:(.+)/)

      if (!dtstartMatch) continue

      const startStr = dtstartMatch[1].trim()
      const endStr = dtendMatch ? dtendMatch[1].trim() : startStr

      // 判断是否是全天事件 (格式为 YYYYMMDD 无时间部分)
      const isAllDay = !startStr.includes('T')

      let date: string
      let startTime: string | undefined
      let endTime: string | undefined

      if (isAllDay) {
        // 全天事件：格式 YYYYMMDD
        date = `${startStr.slice(0, 4)}-${startStr.slice(4, 6)}-${startStr.slice(6, 8)}`
      } else {
        // 有时间的事件：格式 YYYYMMDDTHHMMSS
        const datePart = startStr.split('T')[0]
        const timePart = startStr.split('T')[1]?.slice(0, 4) || '0000'
        date = `${datePart.slice(0, 4)}-${datePart.slice(4, 6)}-${datePart.slice(6, 8)}`
        startTime = `${timePart.slice(0, 2)}:${timePart.slice(2, 4)}`

        if (endStr.includes('T')) {
          const endTimePart = endStr.split('T')[1]?.slice(0, 4) || '0000'
          endTime = `${endTimePart.slice(0, 2)}:${endTimePart.slice(2, 4)}`
        }
      }

      // 获取描述
      const descLines = event.match(/DESCRIPTION:(.+)/g)
      const description = descLines
        ? descLines.map(d => d.replace('DESCRIPTION:', '').replace(/\\n/g, '\n').trim()).join('\n')
        : undefined

      events.push({
        title,
        description: description?.trim(),
        date,
        isAllDay,
        startTime,
        endTime
      })
    } catch (e) {
      console.error('Parse error:', e)
      continue
    }
  }

  return events
}

// 生成 iCal 格式
export function generateICS(events: {
  title: string
  description?: string
  date: string
  isAllDay: boolean
  startTime?: string
  endTime?: string
}[]): string {
  let ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//TimeMaster//EN\n'

  for (const event of events) {
    const startDate = event.date.replace(/-/g, '')
    const endDate = event.date.replace(/-/g, '')

    ics += 'BEGIN:VEVENT\n'
    ics += `SUMMARY:${event.title}\n`

    if (event.isAllDay) {
      ics += `DTSTART;VALUE=DATE:${startDate}\n`
      ics += `DTEND;VALUE=DATE:${endDate}\n`
    } else {
      const startTime = event.startTime?.replace(':', '') + '00' || '000000'
      const endTime = event.endTime?.replace(':', '') + '00' || '000000'
      ics += `DTSTART:${startDate}T${startTime}\n`
      ics += `DTEND:${endDate}T${endTime}\n`
    }

    if (event.description) {
      ics += `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}\n`
    }

    ics += 'END:VEVENT\n'
  }

  ics += 'END:VCALENDAR'
  return ics
}
