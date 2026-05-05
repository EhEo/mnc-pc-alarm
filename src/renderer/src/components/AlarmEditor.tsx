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
const defaultAudio: AlarmAudio = { filePath: 'builtin://VMEVMSG1.WAV', repeatCount: 1, volume: 80, fadeIn: false }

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
          className="bg-[#F3F4F6] dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto flex flex-col"
        >
          {/* 헤더 */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-[#E5E7EB]/50 dark:bg-gray-800/50">
            <div className="flex items-center gap-2">
              <div className="text-[#005FB8] dark:text-blue-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="13" r="8"></circle>
                  <path d="M12 9v4l2 2"></path>
                  <path d="M5 3 2 6"></path>
                  <path d="m22 6-3-3"></path>
                  <path d="M6.38 18.7 4 21"></path>
                  <path d="M17.64 18.67 20 21"></path>
                </svg>
              </div>
              <h2 className="text-lg font-bold text-gray-800 dark:text-white">
                {alarm ? t('alarm.edit', 'Edit alarm') : t('alarm.add', 'Add alarm')}
              </h2>
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-6 py-4 flex flex-col gap-5">
            {/* 이름 */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">{t('alarm.name', 'Alarm name')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('alarm.namePlaceholder')}
                className="fluent-input py-2.5 px-4 shadow-sm border-gray-300 dark:border-gray-600 focus:border-[#005FB8] focus:ring-[#005FB8]/40"
                autoFocus
              />
            </div>

            {/* 반복 유형 탭 */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">{t('schedule.type', 'Repeat schedule')}</label>
              <div className="flex gap-1 p-1 bg-[#E5E7EB] dark:bg-gray-800 rounded-lg">
                {SCHEDULE_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSchedule({ ...schedule, type })}
                    className={`flex-1 py-2 text-xs rounded-md font-medium transition-colors ${
                      schedule.type === type
                        ? 'bg-white dark:bg-gray-700 shadow-sm text-[#005FB8] dark:text-blue-400'
                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                    }`}
                  >
                    {type === 'cron' ? t('schedule.advanced', 'Advanced') : t(`schedule.${type}`)}
                  </button>
                ))}
              </div>

              {/* 동적 폼 */}
              <div className="pt-2 bg-white/40 dark:bg-gray-800/40 rounded-lg p-3">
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
              <label className="text-sm font-medium text-gray-600 dark:text-gray-400">{t('audio.title', 'Alarm sound')}</label>
              <AudioPicker audio={audio} onChange={setAudio} />
            </div>
          </div>

          {/* 푸터 */}
          <div className="flex justify-end items-center gap-4 px-6 py-4 bg-[#E5E7EB]/50 dark:bg-gray-800/50 mt-auto rounded-b-xl">
            <button onClick={onClose} className="text-sm font-medium text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200">
              {t('alarm.cancel', 'Cancel')}
            </button>
            <button
              onClick={handleSave}
              disabled={!name.trim() || saving}
              className="px-6 py-2 bg-[#005FB8] text-white text-sm font-medium rounded-lg hover:bg-[#005FB8]/90 active:scale-95 transition-all disabled:opacity-50"
            >
              {saving ? '...' : t('alarm.save', 'Save alarm')}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
