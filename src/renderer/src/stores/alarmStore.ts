import { create } from 'zustand'
import { Alarm } from '@shared/types'

export interface AlarmStore {
  alarms: Alarm[]
  firingQueue: Alarm[]   // 동시 발화 큐
  isLoading: boolean
  fetchAlarms: () => Promise<void>
  createAlarm: (data: Omit<Alarm, 'id' | 'createdAt'>) => Promise<void>
  updateAlarm: (id: string, partial: Partial<Alarm>) => Promise<void>
  removeAlarm: (id: string) => Promise<void>
  toggleAlarm: (id: string, enabled: boolean) => Promise<void>
  skipNext: (id: string) => Promise<void>
  reorderAlarms: (orderedIds: string[]) => Promise<void>
  enqueueFiring: (alarm: Alarm) => void
  dequeueFiring: () => void
}

export const useAlarmStore = create<AlarmStore>((set) => ({
  alarms: [],
  firingQueue: [],
  isLoading: false,

  fetchAlarms: async () => {
    set({ isLoading: true })
    const alarms = await window.api.alarms.getAll()
    set({ alarms, isLoading: false })
  },

  createAlarm: async (data) => {
    const alarm = await window.api.alarms.create(data)
    set((s) => ({ alarms: [...s.alarms, alarm] }))
  },

  updateAlarm: async (id, partial) => {
    const updated = await window.api.alarms.update(id, partial)
    set((s) => ({ alarms: s.alarms.map((a) => (a.id === id ? updated : a)) }))
  },

  removeAlarm: async (id) => {
    await window.api.alarms.remove(id)
    set((s) => ({ alarms: s.alarms.filter((a) => a.id !== id) }))
  },

  toggleAlarm: async (id, enabled) => {
    const updated = await window.api.alarms.toggle(id, enabled)
    set((s) => ({ alarms: s.alarms.map((a) => (a.id === id ? updated : a)) }))
  },

  skipNext: async (id) => {
    const updated = await window.api.alarms.skipNext(id)
    set((s) => ({ alarms: s.alarms.map((a) => (a.id === id ? updated : a)) }))
  },

  reorderAlarms: async (orderedIds) => {
    const reordered = await window.api.alarms.reorder(orderedIds)
    set({ alarms: reordered })
  },

  enqueueFiring: (alarm) => {
    set((s) => {
      // 중복 방지
      if (s.firingQueue.some((a) => a.id === alarm.id)) return s
      return { firingQueue: [...s.firingQueue, alarm] }
    })
  },

  dequeueFiring: () => {
    set((s) => ({ firingQueue: s.firingQueue.slice(1) }))
  }
}))
