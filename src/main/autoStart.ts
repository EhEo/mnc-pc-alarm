import { app } from 'electron'

export function setAutoStart(enabled: boolean): void {
  app.setLoginItemSettings({
    openAtLogin: enabled,
    // 자동 시작 시 창 없이 트레이로만 실행
    args: enabled ? ['--hidden'] : []
  })
}

export function isAutoStartEnabled(): boolean {
  return app.getLoginItemSettings().openAtLogin
}

// 앱이 --hidden 인수로 실행됐는지 (자동 시작 여부)
export function isHiddenLaunch(): boolean {
  return process.argv.includes('--hidden')
}
