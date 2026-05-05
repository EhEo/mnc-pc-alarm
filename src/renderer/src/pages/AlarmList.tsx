import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Bell } from 'lucide-react'
import { AnimatePresence } from 'framer-motion'
import { Alarm } from '@shared/types'
import { useAlarmStore } from '../stores/alarmStore'
import AlarmCard from '../components/AlarmCard'
import AlarmEditor from '../components/AlarmEditor'

export default function AlarmList() {
  const { t } = useTranslation()
  const { alarms } = useAlarmStore()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Alarm | null | 'new'>(null)

  // 검색 필터 + 정렬 (활성 먼저, 그 다음 다음 발화 시간 순)
  const filtered = alarms
    .filter((a) => a.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (a.enabled !== b.enabled) return a.enabled ? -1 : 1
      return 0
    })

  return (
    <div className="flex flex-col h-full">
      {/* 검색 + 추가 버튼 */}
      <div className="flex items-center gap-2 px-4 py-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('alarm.search')}
            className="fluent-input pl-9 w-full"
          />
        </div>
        <button
          onClick={() => setEditing('new')}
          className="fluent-btn-primary flex items-center gap-1.5"
          aria-label={t('alarm.add')}
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t('alarm.new')}</span>
        </button>
      </div>

      {/* 알람 목록 */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-400">
            <Bell className="w-16 h-16 opacity-20" />
            <div className="text-center">
              <p className="font-medium">{t('alarm.noAlarms')}</p>
              <p className="text-sm">{t('alarm.noAlarmsDesc')}</p>
            </div>
            <button onClick={() => setEditing('new')} className="fluent-btn-primary">
              {t('alarm.add')}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {filtered.map((alarm) => (
                <AlarmCard key={alarm.id} alarm={alarm} onEdit={(a) => setEditing(a)} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* 편집 모달 */}
      {editing !== null && (
        <AlarmEditor
          alarm={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
