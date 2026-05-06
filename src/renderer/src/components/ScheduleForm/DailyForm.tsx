import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlarmSchedule } from '@shared/types'
import TimePicker from '../TimePicker'

interface Props {
  schedule: AlarmSchedule
  onChange: (s: AlarmSchedule) => void
}

export default function DailyForm({ schedule, onChange }: Props) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.time')}</label>
      <TimePicker
        value={schedule.time ?? '07:00'}
        onChange={(time) => onChange({ ...schedule, type: 'daily', time })}
      />
    </div>
  )
}
