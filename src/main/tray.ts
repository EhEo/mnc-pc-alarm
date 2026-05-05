import { Tray, Menu, nativeImage, BrowserWindow, app } from 'electron'
import { join } from 'path'
import { getSettings, setSettings } from './store'

let tray: Tray | null = null

export function createTray(win: BrowserWindow): Tray {
  const iconPath = join(__dirname, '../../resources/icon.png')
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })

  tray = new Tray(icon)
  tray.setToolTip('MNC 알람')

  updateTrayMenu(win)

  // 좌클릭: 창 토글
  tray.on('click', () => {
    if (win.isVisible()) win.hide()
    else { win.show(); win.focus() }
  })

  return tray
}

export function updateTrayMenu(win: BrowserWindow): void {
  if (!tray) return
  const settings = getSettings()

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '창 열기',
      click: () => { win.show(); win.focus() }
    },
    {
      label: '새 알람 추가',
      click: () => {
        win.show(); win.focus()
        win.webContents.send('ui:openAddAlarm')
      }
    },
    { type: 'separator' },
    {
      label: '방해 금지',
      type: 'checkbox',
      checked: settings.doNotDisturb,
      click: (item) => {
        const updated = { ...getSettings(), doNotDisturb: item.checked }
        setSettings(updated)
        win.webContents.send('settings:updated', updated)
        updateTrayMenu(win)
      }
    },
    {
      label: '전체 일시정지...',
      submenu: [
        { label: '15분', click: () => snoozeAll(win, 15) },
        { label: '30분', click: () => snoozeAll(win, 30) },
        { label: '1시간', click: () => snoozeAll(win, 60) },
        { label: '2시간', click: () => snoozeAll(win, 120) }
      ]
    },
    { type: 'separator' },
    {
      label: '종료',
      click: () => app.quit()
    }
  ])

  tray.setContextMenu(contextMenu)

  // DND 활성 시 아이콘 색상 변경 (플레이스홀더 — 실제 아이콘 교체 가능)
  const iconName = settings.doNotDisturb ? 'icon-dnd.png' : 'icon.png'
  const iconPath = join(__dirname, '../../resources', iconName)
  try {
    tray.setImage(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }))
  } catch {
    // 아이콘 파일 없으면 무시
  }
}

function snoozeAll(win: BrowserWindow, minutes: number): void {
  const dayjs = require('dayjs')
  const snoozeUntil = dayjs().add(minutes, 'minute').toISOString()
  const updated = { ...getSettings(), snoozeUntil }
  setSettings(updated)
  win.webContents.send('settings:updated', updated)
  updateTrayMenu(win)
}
