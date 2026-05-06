export interface AlarmSchedule {
  type: 'once' | 'daily' | 'weekly' | 'monthly' | 'cron'
  datetime?: string   // ISO string, 'once' 전용
  time?: string       // 'HH:MM', daily/weekly/monthly 전용
  weekdays?: number[] // 0(일)~6(토), 'weekly' 전용
  dayOfMonth?: number // 1~31, 'monthly' 전용
  cron?: string       // cron 표현식, 'cron' 전용
}

export interface AlarmAudio {
  filePath: string
  repeatCount: number | 'infinite'
  volume: number  // 0~100
  fadeIn: boolean
}

export interface Alarm {
  id: string
  name: string
  enabled: boolean
  schedule: AlarmSchedule
  audio: AlarmAudio
  skipNext?: boolean
  createdAt: string
}

export interface Settings {
  language: 'ko' | 'en'
  theme: 'light' | 'dark' | 'system'
  autoStart: boolean
  startMinimized: boolean
  doNotDisturb: boolean
  snoozeUntil?: string      // ISO timestamp
  defaultSnoozeDuration: number // 분 단위
  firstLaunch: boolean
}

export interface IpcAlarmApi {
  getAll: () => Promise<Alarm[]>
  create: (alarm: Omit<Alarm, 'id' | 'createdAt'>) => Promise<Alarm>
  update: (id: string, partial: Partial<Alarm>) => Promise<Alarm>
  remove: (id: string) => Promise<void>
  toggle: (id: string, enabled: boolean) => Promise<Alarm>
  skipNext: (id: string) => Promise<Alarm>
  reorder: (orderedIds: string[]) => Promise<Alarm[]>
  export: () => Promise<string>
  import: (json: string) => Promise<Alarm[]>
}

export interface IpcSettingsApi {
  get: () => Promise<Settings>
  update: (partial: Partial<Settings>) => Promise<Settings>
}

export interface BuiltinAudio {
  id: string      // 'builtin://VMEVMSG1.WAV' 형태
  filename: string
  labelKo: string
  labelEn: string
}

export interface IpcAudioApi {
  pickFile: () => Promise<string | null>
  getBuiltins: () => Promise<BuiltinAudio[]>
  resolveBuiltinPath: (builtinId: string) => Promise<string>
}

export interface IpcSystemApi {
  setAutoStart: (enabled: boolean) => Promise<void>
  minimizeToTray: () => Promise<void>
  showWindow: () => Promise<void>
  getAccentColor: () => Promise<string>
}

export interface IpcDndApi {
  toggle: (enabled: boolean) => Promise<Settings>
  snoozeAll: (minutes: number) => Promise<Settings>
  resumeAll: () => Promise<Settings>
}

// renderer에서 window.api로 접근하는 타입
export interface ElectronApi {
  alarms: IpcAlarmApi
  settings: IpcSettingsApi
  audio: IpcAudioApi
  system: IpcSystemApi
  dnd: IpcDndApi
  on: (channel: string, callback: (...args: unknown[]) => void) => () => void
}

declare global {
  interface Window {
    api: ElectronApi
  }
}
