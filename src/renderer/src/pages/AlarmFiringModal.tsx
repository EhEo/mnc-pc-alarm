import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import dayjs from 'dayjs'
import { Alarm } from '@shared/types'
import { useAudioPlayer } from '../hooks/useAudioPlayer'
import { useSettingsStore } from '../stores/settingsStore'
import { useAlarmStore } from '../stores/alarmStore'

interface Props {
  alarm: Alarm
  onDismiss: () => void
}

export default function AlarmFiringModal({ alarm, onDismiss }: Props) {
  const { t } = useTranslation()
  const player = useAudioPlayer()
  const { updateSettings } = useSettingsStore()
  const { dequeueFiring } = useAlarmStore()

  useEffect(() => {
    if (alarm.audio.filePath) {
      // 재생 완료 시 모달 자동 닫기 (무한 반복은 onComplete가 호출되지 않음)
      player.play(alarm.audio, () => {
        dequeueFiring()
        onDismiss()
      })
    }
    return () => player.stop()
  }, [alarm.id])

  function handleStop() {
    player.stop()
    dequeueFiring()
    onDismiss()
  }

  async function handleSnooze(minutes: number) {
    player.stop()
    const snoozeUntil = dayjs().add(minutes, 'minute').toISOString()
    await window.api.dnd.snoozeAll(minutes)
    await updateSettings({ snoozeUntil })
    dequeueFiring()
    onDismiss()
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4 text-center"
        >
          {/* 애니메이션 원 */}
          <div className="relative flex items-center justify-center mb-6">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="w-20 h-20 rounded-full bg-accent/20 flex items-center justify-center"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: 0.1 }}
                className="w-14 h-14 rounded-full bg-accent/40 flex items-center justify-center"
              >
                <span className="text-3xl">⏰</span>
              </motion.div>
            </motion.div>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{alarm.name}</h2>
          <p className="text-gray-500 dark:text-gray-400 mb-2">{t('firing.ringing')}</p>
          <p className="text-lg font-semibold text-accent mb-8">{dayjs().format('HH:mm:ss')}</p>

          <button
            onClick={handleStop}
            className="w-full py-3 bg-accent text-white font-semibold rounded-xl mb-3 hover:bg-accent/90 active:scale-95 transition-all"
          >
            {t('firing.stop')}
          </button>

          <div className="flex gap-3">
            <button
              onClick={() => handleSnooze(5)}
              className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {t('firing.snooze5')}
            </button>
            <button
              onClick={() => handleSnooze(10)}
              className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              {t('firing.snooze10')}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
