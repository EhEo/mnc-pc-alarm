import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
import { useTranslation } from 'react-i18next'
import { MoreHorizontal, Music, Clock, GripVertical } from 'lucide-react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import dayjs from 'dayjs'
import { Alarm } from '@shared/types'
import { useAlarmStore } from '../stores/alarmStore'

interface Props {
  alarm: Alarm
  onEdit: (alarm: Alarm) => void
}

function getNextFireLabel(alarm: Alarm, t: (key: string) => string): string {
  const { schedule } = alarm
  if (!alarm.enabled) return t('alarm.disabled')
  if (schedule.type === 'once') {
    if (!schedule.datetime) return '-'
    const d = dayjs(schedule.datetime)
    if (d.isBefore(dayjs())) return t('alarm.expired')
    return d.format('YYYY-MM-DD HH:mm')
  }
  if (schedule.time) {
    const typeLabel = t(`schedule.${schedule.type}`)
    return `${typeLabel} ${schedule.time}`
  }
  return schedule.cron ?? '-'
}

export default function AlarmCard({ alarm, onEdit }: Props) {
  const { t } = useTranslation()
  const { toggleAlarm, removeAlarm, skipNext } = useAlarmStore()
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<{ top?: number; bottom?: number; right: number }>({ right: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: alarm.id,
  })

  const fileName = alarm.audio.filePath.split(/[\\/]/).pop() ?? '-'
  const nextLabel = getNextFireLabel(alarm, t)

  const MENU_HEIGHT = 130 // 3개 항목 × ~36px + 패딩
  const openMenu = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      if (spaceBelow < MENU_HEIGHT) {
        // 아래 공간 부족 → 버튼 위에 표시
        setMenuPos({
          bottom: window.innerHeight - rect.top + 4,
          right: window.innerWidth - rect.right,
        })
      } else {
        setMenuPos({
          top: rect.bottom + 4,
          right: window.innerWidth - rect.right,
        })
      }
    }
    setMenuOpen(true)
  }

  // 스크롤 시 메뉴 닫기
  useEffect(() => {
    if (!menuOpen) return
    const close = () => setMenuOpen(false)
    window.addEventListener('scroll', close, true)
    return () => window.removeEventListener('scroll', close, true)
  }, [menuOpen])

  const menuItems = [
    { label: t('alarm.edit'), action: () => { onEdit(alarm); setMenuOpen(false) } },
    { label: t('alarm.skipNext'), action: () => { skipNext(alarm.id); setMenuOpen(false) } },
    {
      label: t('alarm.delete'), danger: true, action: () => {
        if (confirm(t('alarm.confirmDelete'))) removeAlarm(alarm.id)
        setMenuOpen(false)
      }
    }
  ]

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
    zIndex: isDragging ? 50 : undefined,
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`fluent-card flex items-center gap-3 relative ${!alarm.enabled ? 'opacity-60' : ''}`}
      >
        {/* 드래그 핸들 — 길게 누르면 활성화 */}
        <span
          {...attributes}
          {...listeners}
          className="flex-shrink-0 text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing touch-none"
          aria-label="순서 변경"
        >
          <GripVertical className="w-4 h-4" />
        </span>
        {/* 활성 토글 */}
        <button
          type="button"
          role="switch"
          aria-checked={alarm.enabled}
          onClick={() => toggleAlarm(alarm.id, !alarm.enabled)}
          className="w-12 h-7 rounded-full transition-colors duration-200 relative flex-shrink-0"
          style={{ backgroundColor: alarm.enabled ? '#0095FF' : '#4B5563' }}
        >
          <span
            className="absolute top-[3px] w-[22px] h-[22px] bg-white rounded-full shadow-md transition-transform duration-200"
            style={{ left: 3, transform: alarm.enabled ? 'translateX(20px)' : 'translateX(0px)' }}
          />
        </button>

        {/* 한 줄 정보: 이름 · 시간 · 음원 */}
        <div className="flex-1 min-w-0 flex items-center gap-2 text-sm">
          <span className="font-semibold text-gray-900 dark:text-white truncate shrink-0 max-w-[30%]">
            {alarm.name}
          </span>
          <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">·</span>
          <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400 flex-shrink-0">
            <Clock className="w-3.5 h-3.5" />
            <span className="whitespace-nowrap">{nextLabel}</span>
          </span>
          <span className="text-gray-300 dark:text-gray-600 flex-shrink-0">·</span>
          <span className="flex items-center gap-1 text-gray-400 dark:text-gray-500 min-w-0">
            <Music className="w-3 h-3 flex-shrink-0" />
            <span className="truncate">{fileName}</span>
          </span>
          {alarm.skipNext && (
            <span className="flex-shrink-0 px-2 py-0.5 text-xs rounded-full bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300">
              {t('alarm.skipNext')}
            </span>
          )}
        </div>

        {/* 더보기 버튼 */}
        <button
          ref={btnRef}
          type="button"
          onClick={openMenu}
          className="fluent-btn-ghost p-1.5 rounded-lg flex-shrink-0"
          aria-label="메뉴"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* 드롭다운 메뉴 — Portal로 body에 렌더링해 stacking context 문제 해결 */}
      {menuOpen && ReactDOM.createPortal(
        <>
          <div className="fixed inset-0 z-[9998]" onClick={() => setMenuOpen(false)} />
          <div
            className="fixed z-[9999] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-1 min-w-[140px]"
            style={{ top: menuPos.top, bottom: menuPos.bottom, right: menuPos.right }}
          >
            {menuItems.map((item) => (
              <button
                key={item.label}
                onClick={item.action}
                className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 ${
                  item.danger ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>,
        document.body
      )}
    </>
  )
}
