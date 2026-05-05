import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlarmSchedule } from '@shared/types'

interface Props {
  schedule: AlarmSchedule
  onChange: (s: AlarmSchedule) => void
}

export default function OnceForm({ schedule, onChange }: Props) {
  const { t } = useTranslation()
  const datetime = schedule.datetime ?? ''

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {t('schedule.date')} / {t('schedule.time')}
      </label>
      <input
        type="datetime-local"
        value={datetime ? datetime.slice(0, 16) : ''}
        onChange={(e) =>
          onChange({ ...schedule, type: 'once', datetime: new Date(e.target.value).toISOString() })
        }
        className="fluent-input"
      />
    </div>
  )
}
