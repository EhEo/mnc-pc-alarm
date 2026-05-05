import { create } from 'zustand'
import { Settings } from '@shared/types'
import i18n from '../i18n'

interface SettingsStore {
  settings: Settings | null
  fetchSettings: () => Promise<void>
  updateSettings: (partial: Partial<Settings>) => Promise<void>
}

const defaultSettings: Settings = {
  language: 'ko',
  theme: 'system',
  autoStart: false,
  startMinimized: true,
  doNotDisturb: false,
  defaultSnoozeDuration: 10,
  firstLaunch: false
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: null,

  fetchSettings: async () => {
    const settings = await window.api.settings.get()
    set({ settings })
    i18n.changeLanguage(settings.language)
  },

  updateSettings: async (partial) => {
    const current = get().settings ?? defaultSettings
    const updated = await window.api.settings.update(partial)
    set({ settings: updated })

    if (partial.language && partial.language !== current.language) {
      i18n.changeLanguage(partial.language)
    }
  }
}))
