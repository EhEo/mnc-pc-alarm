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
      <div className="flex justify-between items-center">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{t('schedule.cronExpr', 'CRON EXPRESSION')}</label>
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="16" x2="12" y2="12"></line>
          <line x1="12" y1="8" x2="12.01" y2="8"></line>
        </svg>
      </div>
      <input
        type="text"
        value={expr}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        placeholder="0 7 * * 1-5"
        className={`fluent-input font-mono tracking-widest ${error ? 'border-red-500' : ''}`}
      />
      {error && (
        <p className="text-xs text-red-500">{t('schedule.cronInvalid')}</p>
      )}
      {!error && preview && (
        <div className="mt-1 p-3 bg-[#F0F5FA] dark:bg-blue-900/20 border border-[#E0EBF5] dark:border-blue-800 rounded-md flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[#005FB8] dark:text-blue-400 font-medium">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
            <span>{preview}</span>
          </div>
          <span className="text-[11px] text-gray-500 dark:text-gray-400 pl-6">
            Next run: {new Date(Date.now() + 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>
      )}
    </div>
  )
}
