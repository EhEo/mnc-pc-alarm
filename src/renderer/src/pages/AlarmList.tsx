import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus, Search, Bell } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { Alarm } from '@shared/types'
import { useAlarms } from '../hooks/useAlarms'
import AlarmCard from '../components/AlarmCard'
import AlarmEditor from '../components/AlarmEditor'

export default function AlarmList() {
  const { t } = useTranslation()
  const { alarms, reorderAlarms, fetchAlarms } = useAlarms()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<Alarm | null | 'new'>(null)

  // 500ms 길게 누르거나 5px 이상 이동해야 드래그 시작
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 500, tolerance: 5 },
    })
  )

  const filtered = alarms.filter((a) =>
    a.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = filtered.findIndex((a) => a.id === active.id)
    const newIndex = filtered.findIndex((a) => a.id === over.id)
    const newFilteredOrder = arrayMove(filtered, oldIndex, newIndex)

    // 필터된 항목의 새 순서를 전체 alarms 배열에 머지: 비매칭 알람은 원래 위치 유지
    const filteredIds = new Set(filtered.map((a) => a.id))
    let i = 0
    const merged = alarms.map((a) => (filteredIds.has(a.id) ? newFilteredOrder[i++] : a))

    reorderAlarms(merged.map((a) => a.id))
  }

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
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filtered.map((a) => a.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-2">
                {filtered.map((alarm) => (
                  <AlarmCard key={alarm.id} alarm={alarm} onEdit={(a) => setEditing(a)} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* 편집 모달 */}
      {editing !== null && (
        <AlarmEditor
          alarm={editing === 'new' ? undefined : editing}
          onClose={() => { setEditing(null); fetchAlarms() }}
        />
      )}
    </div>
  )
}
