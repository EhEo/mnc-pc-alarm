import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import cronstrue from 'cronstrue/i18n'
import { AlarmSchedule } from '@shared/types'

interface Props {
  schedule: AlarmSchedule
  onChange: (s: AlarmSchedule) => void
  language: 'ko' | 'en'
}

function validateCron(expr: string): boolean {
  const parts = expr.trim().split(/\s+/)
  return parts.length === 5
}

export default function CronForm({ schedule, onChange, language }: Props) {
  const { t } = useTranslation()
  const [expr, setExpr] = useState(schedule.cron ?? '0 7 * * 1-5')
  const [preview, setPreview] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!validateCron(expr)) {
      setError(true)
      setPreview('')
      return
    }
    try {
      const locale = language === 'ko' ? 'ko' : 'en'
      setPreview(cronstrue.toString(expr, { locale }))
      setError(false)
    } catch {
      setError(true)
      setPreview('')
    }
  }, [expr, language])

  function handleChange(val: string) {
    setExpr(val)
    if (!error) onChange({ ...schedule, type: 'cron', cron: val })
  }

  function handleBlur() {
    if (!error) onChange({ ...schedule, type: 'cron', cron: expr })
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('schedule.cronExpr')}</label>
      <input
        type="text"
        value={expr}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        placeholder="0 7 * * 1-5"
        className={`fluent-input font-mono ${error ? 'border-red-500' : ''}`}
      />
      {error && (
        <p className="text-xs text-red-500">{t('schedule.cronInvalid')}</p>
      )}
      {!error && preview && (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t('schedule.cronPreview')}: {preview}
        </p>
      )}
    </div>
  )
}
