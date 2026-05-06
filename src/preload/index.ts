import { contextBridge, ipcRenderer } from 'electron'
import type { ElectronApi } from '@shared/types'

const api: ElectronApi = {
  alarms: {
    getAll: () => ipcRenderer.invoke('alarms:getAll'),
    create: (data) => ipcRenderer.invoke('alarms:create', data),
    update: (id, partial) => ipcRenderer.invoke('alarms:update', id, partial),
    remove: (id) => ipcRenderer.invoke('alarms:remove', id),
    toggle: (id, enabled) => ipcRenderer.invoke('alarms:toggle', id, enabled),
    skipNext: (id) => ipcRenderer.invoke('alarms:skipNext', id),
    reorder: (orderedIds) => ipcRenderer.invoke('alarms:reorder', orderedIds),
    export: () => ipcRenderer.invoke('alarms:export'),
    import: (json) => ipcRenderer.invoke('alarms:import', json)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (partial) => ipcRenderer.invoke('settings:update', partial)
  },
  audio: {
    pickFile: () => ipcRenderer.invoke('audio:pickFile'),
    getBuiltins: () => ipcRenderer.invoke('audio:getBuiltins'),
    resolveBuiltinPath: (builtinId: string) => ipcRenderer.invoke('audio:resolveBuiltinPath', builtinId)
  },
  system: {
    setAutoStart: (enabled) => ipcRenderer.invoke('system:setAutoStart', enabled),
    minimizeToTray: () => ipcRenderer.invoke('system:minimizeToTray'),
    showWindow: () => ipcRenderer.invoke('system:showWindow'),
    getAccentColor: () => ipcRenderer.invoke('system:getAccentColor')
  },
  dnd: {
    toggle: (enabled) => ipcRenderer.invoke('dnd:toggle', enabled),
    snoozeAll: (minutes) => ipcRenderer.invoke('dnd:snoozeAll', minutes),
    resumeAll: () => ipcRenderer.invoke('dnd:resumeAll')
  },
  on: (channel, callback) => {
    const allowed = [
      'alarm:fired',
      'alarm:snoozed',
      'settings:updated',
      'theme:changed',
      'ui:openAddAlarm'
    ]
    if (!allowed.includes(channel)) return () => {}
    const handler = (_: Electron.IpcRendererEvent, ...args: unknown[]) => callback(...args)
    ipcRenderer.on(channel, handler)
    return () => ipcRenderer.removeListener(channel, handler)
  }
}

contextBridge.exposeInMainWorld('api', api)
