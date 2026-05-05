import { ipcMain, dialog, nativeTheme } from 'electron'
import { randomUUID } from 'crypto'
import dayjs from 'dayjs'
import { Alarm, Settings } from '@shared/types'
import { getAlarms, setAlarms, getSettings, setSettings } from './store'
import { scheduleAlarm, cancelAlarm } from './scheduler'
import { setAutoStart } from './autoStart'
import type { BrowserWindow } from 'electron'

let mainWindow: BrowserWindow | null = null

export function setMainWindow(win: BrowserWindow): void {
  mainWindow = win
}

export function registerIpcHandlers(): void {
  // ── Alarms ──────────────────────────────────────────────
  ipcMain.handle('alarms:getAll', () => getAlarms())

  ipcMain.handle('alarms:create', (_, data: Omit<Alarm, 'id' | 'createdAt'>) => {
    const alarm: Alarm = {
      ...data,
      id: randomUUID(),
      createdAt: new Date().toISOString()
    }
    const alarms = [...getAlarms(), alarm]
    setAlarms(alarms)
    scheduleAlarm(alarm, mainWindow)
    return alarm
  })

  ipcMain.handle('alarms:update', (_, id: string, partial: Partial<Alarm>) => {
    const alarms = getAlarms()
    const idx = alarms.findIndex((a) => a.id === id)
    if (idx === -1) throw new Error(`Alarm ${id} not found`)
    const updated = { ...alarms[idx], ...partial }
    alarms[idx] = updated
    setAlarms(alarms)
    cancelAlarm(id)
    scheduleAlarm(updated, mainWindow)
    return updated
  })

  ipcMain.handle('alarms:remove', (_, id: string) => {
    cancelAlarm(id)
    setAlarms(getAlarms().filter((a) => a.id !== id))
  })

  ipcMain.handle('alarms:toggle', (_, id: string, enabled: boolean) => {
    const alarms = getAlarms()
    const idx = alarms.findIndex((a) => a.id === id)
    if (idx === -1) throw new Error(`Alarm ${id} not found`)
    alarms[idx] = { ...alarms[idx], enabled }
    setAlarms(alarms)
    if (enabled) scheduleAlarm(alarms[idx], mainWindow)
    else cancelAlarm(id)
    return alarms[idx]
  })

  ipcMain.handle('alarms:skipNext', (_, id: string) => {
    const alarms = getAlarms()
    const idx = alarms.findIndex((a) => a.id === id)
    if (idx === -1) throw new Error(`Alarm ${id} not found`)
    alarms[idx] = { ...alarms[idx], skipNext: true }
    setAlarms(alarms)
    return alarms[idx]
  })

  ipcMain.handle('alarms:export', () => {
    return JSON.stringify({ alarms: getAlarms(), exportedAt: new Date().toISOString() }, null, 2)
  })

  ipcMain.handle('alarms:import', (_, json: string) => {
    const data = JSON.parse(json) as { alarms: Alarm[] }
    if (!Array.isArray(data.alarms)) throw new Error('잘못된 형식입니다.')
    const imported = data.alarms.map((a) => ({ ...a, id: randomUUID(), createdAt: new Date().toISOString() }))
    const merged = [...getAlarms(), ...imported]
    setAlarms(merged)
    for (const alarm of imported) scheduleAlarm(alarm, mainWindow)
    return merged
  })

  // ── Settings ─────────────────────────────────────────────
  ipcMain.handle('settings:get', () => getSettings())

  ipcMain.handle('settings:update', (_, partial: Partial<Settings>) => {
    const updated = { ...getSettings(), ...partial }
    setSettings(updated)
    return updated
  })

  // ── Audio ────────────────────────────────────────────────
  ipcMain.handle('audio:pickFile', async () => {
    const result = await dialog.showOpenDialog({
      title: '오디오 파일 선택',
      filters: [{ name: '오디오', extensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'] }],
      properties: ['openFile']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  // ── System ───────────────────────────────────────────────
  ipcMain.handle('system:setAutoStart', (_, enabled: boolean) => {
    setAutoStart(enabled)
    const settings = getSettings()
    setSettings({ ...settings, autoStart: enabled })
  })

  ipcMain.handle('system:minimizeToTray', () => {
    mainWindow?.hide()
  })

  ipcMain.handle('system:showWindow', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  ipcMain.handle('system:getAccentColor', () => {
    // Windows 시스템 강조 색상 — nativeTheme에서 직접 제공하지 않아 고정값 사용
    // 실제 레지스트리 값은 systemPreferences.getAccentColor() (Mac 전용)이므로 fallback
    return '#0078d4'
  })

  // ── DND ──────────────────────────────────────────────────
  ipcMain.handle('dnd:toggle', (_, enabled: boolean) => {
    const updated = { ...getSettings(), doNotDisturb: enabled }
    setSettings(updated)
    return updated
  })

  ipcMain.handle('dnd:snoozeAll', (_, minutes: number) => {
    const snoozeUntil = dayjs().add(minutes, 'minute').toISOString()
    const updated = { ...getSettings(), snoozeUntil }
    setSettings(updated)
    return updated
  })

  ipcMain.handle('dnd:resumeAll', () => {
    const updated = { ...getSettings(), snoozeUntil: undefined, doNotDisturb: false }
    setSettings(updated)
    return updated
  })

  // ── Theme ────────────────────────────────────────────────
  nativeTheme.on('updated', () => {
    mainWindow?.webContents.send('theme:changed', nativeTheme.shouldUseDarkColors ? 'dark' : 'light')
  })
}
