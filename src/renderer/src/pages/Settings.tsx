import React, { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSettingsStore } from '../stores/settingsStore'
import { useAlarmStore } from '../stores/alarmStore'

export default function Settings() {
  const { t } = useTranslation()
  const { settings, updateSettings } = useSettingsStore()
  const { fetchAlarms } = useAlarmStore()
  const importRef = useRef<HTMLInputElement>(null)

  if (!settings) return null

  async function handleAutoStart(enabled: boolean) {
    await window.api.system.setAutoStart(enabled)
    await updateSettings({ autoStart: enabled })
  }

  async function handleExport() {
    const json = await window.api.alarms.export()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `mnc-alarms-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    try {
      await window.api.alarms.import(text)
      await fetchAlarms()
      alert(t('settings.importSuccess', { count: JSON.parse(text).alarms?.length ?? 0 }))
    } catch {
      alert(t('settings.importError'))
    }
    if (importRef.current) importRef.current.value = ''
  }

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800">
      <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
      <div>{children}</div>
    </div>
  )

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-12 h-7 rounded-full transition-colors duration-200 relative flex-shrink-0"
      style={{ backgroundColor: checked ? '#0095FF' : '#4B5563' }}
    >
      <span
        className="absolute top-[3px] w-[22px] h-[22px] bg-white rounded-full shadow-md transition-transform duration-200"
        style={{ left: 3, transform: checked ? 'translateX(20px)' : 'translateX(0px)' }}
      />
    </button>
  )

  return (
    <div className="flex flex-col h-full overflow-y-auto px-4 py-4">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{t('settings.title')}</h2>

      {/* 언어 */}
      <Row label={t('settings.language')}>
        <div className="flex gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(['ko', 'en'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => updateSettings({ language: lang })}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${settings.language === lang ? 'bg-white dark:bg-gray-700 shadow font-medium' : 'text-gray-500'}`}
            >
              {lang === 'ko' ? '한국어' : 'English'}
            </button>
          ))}
        </div>
      </Row>

      {/* 테마 */}
      <Row label={t('settings.theme')}>
        <div className="flex gap-1 p-0.5 bg-gray-100 dark:bg-gray-800 rounded-lg">
          {(['light', 'dark', 'system'] as const).map((theme) => (
            <button
              key={theme}
              onClick={() => updateSettings({ theme })}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${settings.theme === theme ? 'bg-white dark:bg-gray-700 shadow font-medium' : 'text-gray-500'}`}
            >
              {t(`settings.theme${theme.charAt(0).toUpperCase() + theme.slice(1)}`)}
            </button>
          ))}
        </div>
      </Row>

      {/* 자동 시작 */}
      <Row label={t('settings.autoStart')}>
        <Toggle checked={settings.autoStart} onChange={handleAutoStart} />
      </Row>

      {/* 최소화 시작 */}
      <Row label={t('settings.startMinimized')}>
        <Toggle
          checked={settings.startMinimized}
          onChange={(v) => updateSettings({ startMinimized: v })}
        />
      </Row>

      {/* 기본 스누즈 */}
      <Row label={t('settings.defaultSnooze')}>
        <input
          type="number"
          min={1}
          max={60}
          value={settings.defaultSnoozeDuration}
          onChange={(e) => updateSettings({ defaultSnoozeDuration: parseInt(e.target.value, 10) })}
          className="fluent-input w-20 text-right"
        />
      </Row>

      {/* 백업 */}
      <div className="mt-6">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t('settings.backup')}</p>
        <div className="flex gap-2">
          <button onClick={handleExport} className="fluent-btn-secondary text-sm">
            {t('settings.export')}
          </button>
          <button onClick={() => importRef.current?.click()} className="fluent-btn-secondary text-sm">
            {t('settings.import')}
          </button>
          <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>
      </div>

      {/* 정보 */}
      <div className="mt-8 text-xs text-gray-400 dark:text-gray-600">
        {t('settings.version', { version: '1.0.0' })}
      </div>
    </div>
  )
}
