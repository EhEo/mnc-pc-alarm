import * as schedule from 'node-schedule'
import { existsSync } from 'fs'
import { join } from 'path'
import { app, BrowserWindow, Notification, powerMonitor } from 'electron'
import { is } from '@electron-toolkit/utils'
import dayjs from 'dayjs'
import { Alarm, AlarmSchedule } from '@shared/types'
import { getAlarms, getSettings, setAlarms } from './store'

function resolveAudioPath(filePath: string): string {
  if (filePath.startsWith('builtin://')) {
    const filename = filePath.slice('builtin://'.length)
    const wavDir = is.dev ? join(app.getAppPath(), 'wav') : join(process.resourcesPath, 'wav')
    return join(wavDir, filename)
  }
  return filePath
}

const jobs = new Map<string, schedule.Job>()

function buildCronExpression(s: AlarmSchedule): string | null {
  switch (s.type) {
    case 'cron':
      return s.cron ?? null
    case 'daily': {
      const [h, m] = (s.time ?? '00:00').split(':')
      return `${m} ${h} * * *`
    }
    case 'weekly': {
      const [h, m] = (s.time ?? '00:00').split(':')
      const days = (s.weekdays ?? []).join(',')
      if (!days) return null
      return `${m} ${h} * * ${days}`
    }
    case 'monthly': {
      const [h, m] = (s.time ?? '00:00').split(':')
      return `${m} ${h} ${s.dayOfMonth ?? 1} * *`
    }
    case 'once':
      return null // Date 객체로 직접 처리
    default:
      return null
  }
}

function fireAlarm(alarm: Alarm, win: BrowserWindow | null): void {
  const settings = getSettings()

  // DND 또는 전체 스누즈 중이면 발화 건너뜀
  if (settings.doNotDisturb) return
  if (settings.snoozeUntil && dayjs().isBefore(dayjs(settings.snoozeUntil))) return

  // skipNext 처리: 이번 회차만 건너뛰고 플래그 초기화
  if (alarm.skipNext) {
    const alarms = getAlarms().map((a) =>
      a.id === alarm.id ? { ...a, skipNext: false } : a
    )
    setAlarms(alarms)
    return
  }

  // 오디오 파일 존재 확인 (builtin:// 경로는 실제 경로로 변환 후 검사)
  const audioPath = resolveAudioPath(alarm.audio.filePath)
  if (!existsSync(audioPath)) {
    new Notification({
      title: '알람 오류',
      body: `"${alarm.name}" 오디오 파일을 찾을 수 없습니다.`
    }).show()
    return
  }

  // renderer에 알람 발화 이벤트 전송
  if (win && !win.isDestroyed()) {
    win.webContents.send('alarm:fired', alarm)
    if (!win.isVisible()) win.show()
    win.focus()
  } else {
    // 창이 없을 때 시스템 알림으로 대체
    new Notification({
      title: `⏰ ${alarm.name}`,
      body: '알람이 울리고 있습니다.'
    }).show()
  }
}

export function scheduleAlarm(alarm: Alarm, win: BrowserWindow | null): void {
  cancelAlarm(alarm.id)
  if (!alarm.enabled) return

  const { schedule: s } = alarm

  if (s.type === 'once') {
    const fireDate = dayjs(s.datetime)
    // 과거 시각이면 만료 처리
    if (fireDate.isBefore(dayjs())) return

    const job = schedule.scheduleJob(fireDate.toDate(), () => {
      fireAlarm(alarm, win)
      jobs.delete(alarm.id)
    })
    if (job) jobs.set(alarm.id, job)
    return
  }

  const cronExpr = buildCronExpression(s)
  if (!cronExpr) return

  const job = schedule.scheduleJob(cronExpr, () => {
    // 최신 alarm 데이터를 store에서 읽어 skipNext 등 변경사항 반영
    const current = getAlarms().find((a) => a.id === alarm.id)
    if (current) fireAlarm(current, win)
  })
  if (job) jobs.set(alarm.id, job)
}

export function cancelAlarm(id: string): void {
  const job = jobs.get(id)
  if (job) {
    job.cancel()
    jobs.delete(id)
  }
}

export function rescheduleAll(win: BrowserWindow | null): void {
  // 모든 잡 취소 후 재등록 (sleep/wake, 앱 재시작 후 호출)
  for (const [, job] of jobs) job.cancel()
  jobs.clear()

  const alarms = getAlarms()
  for (const alarm of alarms) {
    scheduleAlarm(alarm, win)
  }
}

export function initPowerMonitor(win: BrowserWindow | null): void {
  // 절전 모드 복귀 시 스케줄 재계산 (노트북 필수)
  powerMonitor.on('resume', () => {
    rescheduleAll(win)
  })
}
