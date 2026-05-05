import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Alarm, AlarmSchedule, AlarmAudio } from '@shared/types'
import { useAlarmStore } from '../stores/alarmStore'
import { useSettingsStore } from '../stores/settingsStore'
import AudioPicker from './AudioPicker'
import OnceForm from './ScheduleForm/OnceForm'
import DailyForm from './ScheduleForm/DailyForm'
import WeeklyForm from './ScheduleForm/WeeklyForm'
import MonthlyForm from './ScheduleForm/MonthlyForm'
import CronForm from './ScheduleForm/CronForm'

interface Props {
  alarm?: Alarm        // undefined = 새 알람
  onClose: () => void
}

const SCHEDULE_TYPES: AlarmSchedule['type'][] = ['once', 'daily', 'weekly', 'monthly', 'cron']

const defaultSchedule: AlarmSchedule = { type: 'daily', time: '07:00' }
const defaultAudio: AlarmAudio = { filePath: '', repeatCount: 1, volume: 80, fadeIn: false }

export default function AlarmEditor({ alarm, onClose }: Props) {
  const { t } = useTranslation()
  const { createAlarm, updateAlarm } = useAlarmStore()
  const { settings } = useSettingsStore()
  const lang = settings?.language ?? 'ko'

  const [name, setName] = useState(alarm?.name ?? '')
  const [schedule, setSchedule] = useState<AlarmSchedule>(alarm?.schedule ?? defaultSchedule)
  const [audio, setAudio] = useState<AlarmAudio>(alarm?.audio ?? defaultAudio)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    try {
      if (alarm) {
        await updateAlarm(alarm.id, { name: name.trim(), schedule, audio })
      } else {
        await createAlarm({ name: name.trim(), schedule, audio, enabled: true })
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {alarm ? t('alarm.edit') : t('alarm.add')}
            </h2>
            <button onClick={onClose} className="fluent-btn-ghost p-1.5 rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-4 flex flex-col gap-5">
            {/* 이름 */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('alarm.name')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('alarm.namePlaceholder')}
                className="fluent-input"
                autoFocus
              />
            </div>

            {/* 반복 유형 탭 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.type')}</label>
              <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                {SCHEDULE_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSchedule({ ...schedule, type })}
                    className={`flex-1 py-1.5 text-xs rounded-md font-medium transition-colors ${
                      schedule.type === type
                        ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white'
                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    {t(`schedule.${type}`)}
                  </button>
                ))}
              </div>

              {/* 동적 폼 */}
              <div className="pt-2">
                {schedule.type === 'once' && <OnceForm schedule={schedule} onChange={setSchedule} />}
                {schedule.type === 'daily' && <DailyForm schedule={schedule} onChange={setSchedule} />}
                {schedule.type === 'weekly' && <WeeklyForm schedule={schedule} onChange={setSchedule} />}
                {schedule.type === 'monthly' && <MonthlyForm schedule={schedule} onChange={setSchedule} />}
                {schedule.type === 'cron' && (
                  <CronForm schedule={schedule} onChange={setSchedule} language={lang} />
                )}
              </div>
            </div>

            {/* 오디오 섹션 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('audio.title')}</label>
              <AudioPicker audio={audio} onChange={setAudio} />
            </div>
          </div>

          {/* 푸터 */}
          <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <button onClick={onClose} className="fluent-btn-secondary">
              {t('alarm.cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={!name.trim() || saving}
              className="fluent-btn-primary"
            >
              {saving ? '...' : t('alarm.save')}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
