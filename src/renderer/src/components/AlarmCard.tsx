import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MoreHorizontal, Music, Clock } from 'lucide-react'
import { motion } from 'framer-motion'
import dayjs from 'dayjs'
import { Alarm } from '@shared/types'
import { useAlarmStore } from '../stores/alarmStore'

interface Props {
  alarm: Alarm
  onEdit: (alarm: Alarm) => void
}

function getNextFireLabel(alarm: Alarm, t: (key: string) => string): string {
  const { schedule } = alarm
  if (!alarm.enabled) return t('alarm.disabled')
  if (schedule.type === 'once') {
    if (!schedule.datetime) return '-'
    const d = dayjs(schedule.datetime)
    if (d.isBefore(dayjs())) return t('alarm.expired')
    return d.format('YYYY-MM-DD HH:mm')
  }
  if (schedule.time) {
    const typeLabel = t(`schedule.${schedule.type}`)
    return `${typeLabel} ${schedule.time}`
  }
  return schedule.cron ?? '-'
}

export default function AlarmCard({ alarm, onEdit }: Props) {
  const { t } = useTranslation()
  const { toggleAlarm, removeAlarm, skipNext } = useAlarmStore()
  const [menuOpen, setMenuOpen] = useState(false)

  const fileName = alarm.audio.filePath.split(/[\\/]/).pop() ?? '-'
  const nextLabel = getNextFireLabel(alarm, t)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: alarm.enabled ? 1 : 0.5, y: 0 }}
      className={`fluent-card flex items-start gap-4 relative ${!alarm.enabled ? 'opacity-60' : ''}`}
    >
      {/* 활성 토글 */}
      <div className="flex items-center pt-1">
        <button
          type="button"
          role="switch"
          aria-checked={alarm.enabled}
          onClick={() => toggleAlarm(alarm.id, !alarm.enabled)}
          className={`w-11 h-6 rounded-full transition-colors relative ${
            alarm.enabled ? 'bg-accent' : 'bg-gray-300 dark:bg-gray-600'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
              alarm.enabled ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* 정보 */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white truncate">{alarm.name}</p>
        <div className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 mt-0.5">
          <Clock className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{nextLabel}</span>
        </div>
        <div className="flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500 mt-0.5">
          <Music className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">{fileName}</span>
        </div>
        {alarm.skipNext && (
          <span className="inline-block mt-1 px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
            {t('alarm.skipNext')}
          </span>
        )}
      </div>

      {/* 더보기 메뉴 */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="fluent-btn-ghost p-1.5 rounded-lg"
          aria-label="메뉴"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
            <div className="absolute right-0 top-8 z-20 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 min-w-[140px]">
              {[
                { label: t('alarm.edit'), action: () => { onEdit(alarm); setMenuOpen(false) } },
                { label: t('alarm.skipNext'), action: () => { skipNext(alarm.id); setMenuOpen(false) } },
                { label: t('alarm.delete'), action: () => {
                  if (confirm(t('alarm.confirmDelete'))) { removeAlarm(alarm.id) }
                  setMenuOpen(false)
                }, danger: true }
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 ${
                    item.danger ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </motion.div>
  )
}
