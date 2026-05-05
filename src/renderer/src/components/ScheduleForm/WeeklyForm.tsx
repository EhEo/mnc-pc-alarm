import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlarmSchedule } from '@shared/types'

interface Props {
  schedule: AlarmSchedule
  onChange: (s: AlarmSchedule) => void
}

const DAY_INDICES = [0, 1, 2, 3, 4, 5, 6]

export default function WeeklyForm({ schedule, onChange }: Props) {
  const { t } = useTranslation()
  const selected = schedule.weekdays ?? []

  function toggleDay(day: number) {
    const next = selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day]
    onChange({ ...schedule, type: 'weekly', weekdays: next.sort() })
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.weekdays')}</label>
      <div className="flex gap-2 flex-wrap">
        {DAY_INDICES.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => toggleDay(d)}
            className={`w-10 h-10 rounded-full text-sm font-medium transition-colors ${
              selected.includes(d)
                ? 'bg-accent text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {t(`schedule.days.${d}`)}
          </button>
        ))}
      </div>
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.time')}</label>
      <input
        type="time"
        value={schedule.time ?? '07:00'}
        onChange={(e) => onChange({ ...schedule, type: 'weekly', time: e.target.value, weekdays: selected })}
        className="fluent-input"
      />
    </div>
  )
}
