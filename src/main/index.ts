import { app, BrowserWindow, shell, nativeTheme } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerIpcHandlers, setMainWindow } from './ipc'
import { createTray } from './tray'
import { rescheduleAll, initPowerMonitor } from './scheduler'
import { getSettings, setSettings } from './store'
import { isHiddenLaunch } from './autoStart'

function createWindow(): BrowserWindow {
  const settings = getSettings()

  const win = new BrowserWindow({
    width: 680,
    height: 960,
    minWidth: 480,
    minHeight: 720,
    show: false,
    frame: true,
    titleBarStyle: 'default',
    icon: join(__dirname, '../../resources/icon.png'),
    // Windows 11 Mica 효과
    ...(process.platform === 'win32'
      ? { backgroundMaterial: 'mica' as 'mica', transparent: false }
      : {}),
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      // dev 모드에서는 localhost에서 file:// 오디오 로드가 막히므로 webSecurity 해제
      // 프로덕션에서는 file:// 로딩이므로 이 설정 불필요
      webSecurity: !is.dev
    }
  })

  // 시스템 테마 초기 적용
  if (settings.theme === 'dark') nativeTheme.themeSource = 'dark'
  else if (settings.theme === 'light') nativeTheme.themeSource = 'light'
  else nativeTheme.themeSource = 'system'

  win.on('ready-to-show', () => {
    // 개발 모드에서는 항상 창 표시
    if (is.dev) {
      win.show()
      return
    }
    // 자동 시작(--hidden)이 아니고, 최소화 설정도 아닐 때만 표시
    if (!isHiddenLaunch() && !settings.startMinimized) {
      win.show()
    }
  })

  // 창 닫기 버튼 → 종료 대신 트레이로 숨김
  win.on('close', (e) => {
    if (!(app as unknown as { isQuitting?: boolean }).isQuitting) {
      e.preventDefault()
      win.hide()
    }
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.mnc.alarm')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  const win = createWindow()
  setMainWindow(win)

  registerIpcHandlers()
  createTray(win)
  rescheduleAll(win)
  initPowerMonitor(win)

  // 첫 실행 시 창 표시 — ready-to-show 이후 실행되도록 once로 등록
  win.once('ready-to-show', () => {
    const settings = getSettings()
    if (settings.firstLaunch) {
      win.show()
      win.focus()
      setSettings({ ...settings, firstLaunch: false })
    }
  })

  app.on('activate', () => {
    win.show()
    win.focus()
  })
})

app.on('window-all-closed', () => {
  // 트레이 앱이므로 모든 창이 닫혀도 종료하지 않음
})

app.on('before-quit', () => {
  ;(app as unknown as { isQuitting?: boolean }).isQuitting = true
})
