import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlarmSchedule } from '@shared/types'

interface Props {
  schedule: AlarmSchedule
  onChange: (s: AlarmSchedule) => void
}

export default function MonthlyForm({ schedule, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.dayOfMonth')}</label>
      <input
        type="number"
        min={1}
        max={31}
        value={schedule.dayOfMonth ?? 1}
        onChange={(e) =>
          onChange({ ...schedule, type: 'monthly', dayOfMonth: parseInt(e.target.value, 10) })
        }
        className="fluent-input w-24"
      />
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.time')}</label>
      <input
        type="time"
        value={schedule.time ?? '07:00'}
        onChange={(e) =>
          onChange({ ...schedule, type: 'monthly', time: e.target.value, dayOfMonth: schedule.dayOfMonth ?? 1 })
        }
        className="fluent-input"
      />
    </div>
  )
}
