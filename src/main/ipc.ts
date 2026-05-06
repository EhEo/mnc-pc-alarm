import { ipcMain, dialog, nativeTheme, app } from 'electron'
import { randomUUID } from 'crypto'
import { join } from 'path'
import dayjs from 'dayjs'
import { is } from '@electron-toolkit/utils'
import { Alarm, Settings, BuiltinAudio } from '@shared/types'
import { getAlarms, setAlarms, getSettings, setSettings } from './store'
import { scheduleAlarm, cancelAlarm } from './scheduler'
import { setAutoStart } from './autoStart'
import type { BrowserWindow } from 'electron'

const BUILTIN_AUDIOS: BuiltinAudio[] = [
  { id: 'builtin://VMEVMSG1.WAV', filename: 'VMEVMSG1.WAV', labelKo: '종소리', labelEn: 'Bell' },
  { id: 'builtin://VMEVMSG2.WAV', filename: 'VMEVMSG2.WAV', labelKo: '멜로디', labelEn: 'Melody' },
  { id: 'builtin://VMEVMSG3.WAV', filename: 'VMEVMSG3.WAV', labelKo: '아침운동', labelEn: 'Morning Exercise' },
  { id: 'builtin://VMEVMSG4.WAV', filename: 'VMEVMSG4.WAV', labelKo: '공지음원', labelEn: 'Announcement' },
]

function getWavDir(): string {
  return is.dev
    ? join(app.getAppPath(), 'wav')
    : join(process.resourcesPath, 'wav')
}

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

  ipcMain.handle('alarms:reorder', (_, orderedIds: string[]) => {
    const alarms = getAlarms()
    const map = new Map(alarms.map((a) => [a.id, a]))
    const reordered = orderedIds.map((id) => map.get(id)).filter(Boolean) as Alarm[]
    setAlarms(reordered)
    return reordered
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
    if (partial.theme) {
      if (partial.theme === 'dark') nativeTheme.themeSource = 'dark'
      else if (partial.theme === 'light') nativeTheme.themeSource = 'light'
      else nativeTheme.themeSource = 'system'
    }
    return updated
  })

  // ── Audio ────────────────────────────────────────────────
  ipcMain.handle('audio:getBuiltins', () => BUILTIN_AUDIOS)

  ipcMain.handle('audio:resolveBuiltinPath', (_: Electron.IpcMainInvokeEvent, builtinId: string) => {
    const audio = BUILTIN_AUDIOS.find((a) => a.id === builtinId)
    if (!audio) throw new Error(`Unknown builtin: ${builtinId}`)
    return join(getWavDir(), audio.filename)
  })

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
