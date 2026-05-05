import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import dayjs from 'dayjs'
import { BellOff } from 'lucide-react'
import { useSettingsStore } from '../stores/settingsStore'

export default function DndBanner() {
  const { t } = useTranslation()
  const { settings, updateSettings } = useSettingsStore()
  const [remaining, setRemaining] = useState('')

  useEffect(() => {
    if (!settings?.snoozeUntil) { setRemaining(''); return }

    const update = () => {
      const diff = dayjs(settings.snoozeUntil).diff(dayjs(), 'second')
      if (diff <= 0) {
        updateSettings({ snoozeUntil: undefined })
        return
      }
      const m = Math.floor(diff / 60)
      const s = diff % 60
      setRemaining(t('dnd.remaining', { minutes: m, seconds: s }))
    }

    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [settings?.snoozeUntil])

  const isDnd = settings?.doNotDisturb
  const isSnooze = settings?.snoozeUntil && dayjs().isBefore(dayjs(settings.snoozeUntil))

  if (!isDnd && !isSnooze) return null

  async function handleResume() {
    await window.api.dnd.resumeAll()
    await updateSettings({ doNotDisturb: false, snoozeUntil: undefined })
  }

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: 'auto', opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      className="bg-yellow-50 dark:bg-yellow-900/30 border-b border-yellow-200 dark:border-yellow-700"
    >
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-300">
          <BellOff className="w-4 h-4" />
          <span className="text-sm font-medium">
            {isDnd ? t('dnd.active') : remaining}
          </span>
        </div>
        <button
          onClick={handleResume}
          className="text-xs font-medium px-3 py-1 rounded-md bg-yellow-200 dark:bg-yellow-700 text-yellow-800 dark:text-yellow-200 hover:bg-yellow-300 dark:hover:bg-yellow-600 transition-colors"
        >
          {t('dnd.resume')}
        </button>
      </div>
    </motion.div>
  )
}
