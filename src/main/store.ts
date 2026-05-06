import Store from 'electron-store'
import { app } from 'electron'
import { is } from '@electron-toolkit/utils'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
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

// 번들에 포함된 seed 알람 데이터 로드 (사용자 데이터가 없을 때만 적용됨)
function loadSeedAlarms(): Alarm[] {
  try {
    const seedPath = is.dev
      ? join(app.getAppPath(), 'resources', 'seed-data.json')
      : join(process.resourcesPath, 'seed-data.json')
    if (existsSync(seedPath)) {
      const data = JSON.parse(readFileSync(seedPath, 'utf-8'))
      return Array.isArray(data.alarms) ? data.alarms : []
    }
  } catch (err) {
    console.error('Failed to load seed alarms:', err)
  }
  return []
}

const seedAlarms = loadSeedAlarms()

export const store = new Store<StoreSchema>({
  name: 'mnc-alarm-data',
  defaults: {
    alarms: seedAlarms,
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
