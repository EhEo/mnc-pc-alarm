import Store from 'electron-store'
import { Alarm, Settings } from '@shared/types'

interface StoreSchema {
  alarms: Alarm[]
  settings: Settings
}

const defaultSettings: Settings = {
  language: 'ko',
  theme: 'system',
  autoStart: false,
  startMinimized: true,
  doNotDisturb: false,
  defaultSnoozeDuration: 10,
  firstLaunch: true
}

export const store = new Store<StoreSchema>({
  name: 'mnc-alarm-data',
  defaults: {
    alarms: [],
    settings: defaultSettings
  },
  schema: {
    alarms: { type: 'array' },
    settings: { type: 'object' }
  }
})

export function getAlarms(): Alarm[] {
  return store.get('alarms', [])
}

export function setAlarms(alarms: Alarm[]): void {
  store.set('alarms', alarms)
}

export function getSettings(): Settings {
  const saved = store.get('settings', defaultSettings)
  // 기본값 병합 — 새 필드 추가 시 기존 사용자도 대응
  return { ...defaultSettings, ...saved }
}

export function setSettings(settings: Settings): void {
  store.set('settings', settings)
}
