import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Settings as SettingsIcon, Bell } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import { useAlarmStore } from './stores/alarmStore'
import { useSettingsStore } from './stores/settingsStore'
import AlarmList from './pages/AlarmList'
import Settings from './pages/Settings'
import AlarmFiringModal from './pages/AlarmFiringModal'
import DndBanner from './components/DndBanner'
import { Alarm } from '@shared/types'

type Page = 'alarms' | 'settings'

export default function App() {
  const { t } = useTranslation()
  const { fetchAlarms, firingQueue, enqueueFiring, dequeueFiring } = useAlarmStore()
  const { fetchSettings, settings } = useSettingsStore()
  const [page, setPage] = useState<Page>('alarms')

  // 초기 데이터 로드
  useEffect(() => {
    fetchSettings()
    fetchAlarms()
  }, [])

  // 테마 적용
  useEffect(() => {
    if (!settings) return
    const root = document.documentElement
    if (settings.theme === 'dark') root.classList.add('dark')
    else if (settings.theme === 'light') root.classList.remove('dark')
    else {
      // system
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      if (mq.matches) root.classList.add('dark')
      else root.classList.remove('dark')
    }
  }, [settings?.theme])

  // IPC 이벤트 리스너 등록
  useEffect(() => {
    const unsubFired = window.api.on('alarm:fired', (alarm) => {
      enqueueFiring(alarm as Alarm)
    })

    const unsubSettings = window.api.on('settings:updated', () => {
      fetchSettings()
    })

    const unsubOpenAdd = window.api.on('ui:openAddAlarm', () => {
      setPage('alarms')
      // AlarmList 내부에서 처리하도록 이벤트 브로드캐스트 (간단 구현: 여기선 페이지 전환만)
    })

    const unsubTheme = window.api.on('theme:changed', (theme) => {
      const root = document.documentElement
      if (theme === 'dark') root.classList.add('dark')
      else root.classList.remove('dark')
    })

    return () => {
      unsubFired()
      unsubSettings()
      unsubOpenAdd()
      unsubTheme()
    }
  }, [])

  const currentFiring = firingQueue[0]

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-transparent">
      {/* DND 배너 */}
      <AnimatePresence>
        {(settings?.doNotDisturb || settings?.snoozeUntil) && <DndBanner />}
      </AnimatePresence>

      {/* 헤더 */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200/60 dark:border-gray-700/60 bg-white/60 dark:bg-gray-900/60 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-accent" />
          <h1 className="text-base font-semibold text-gray-900 dark:text-white">{t('app.title')}</h1>
        </div>
        <button
          onClick={() => setPage(page === 'settings' ? 'alarms' : 'settings')}
          className={`fluent-btn-ghost p-2 rounded-lg ${page === 'settings' ? 'text-accent' : ''}`}
          aria-label={t('settings.title')}
        >
          <SettingsIcon className="w-5 h-5" />
        </button>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="flex-1 overflow-hidden">
        {page === 'alarms' ? <AlarmList /> : <Settings />}
      </main>

      {/* 알람 발화 모달 */}
      <AnimatePresence>
        {currentFiring && (
          <AlarmFiringModal
            key={currentFiring.id}
            alarm={currentFiring}
            onDismiss={dequeueFiring}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
