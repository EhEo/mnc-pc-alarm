import React, { useState } from 'react'
import ReactDOM from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Clock } from 'lucide-react'

interface Props {
  value: string          // "HH:MM" 24시간 형식
  onChange: (time: string) => void
}

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]

// 분 그리드: 6열 10행
// flat index i → value = floor(i/6) + (i%6)*10
// Row 0: 00 10 20 30 40 50 / Row 1: 01 11 21 31 41 51 …
const MINUTE_VALUES = Array.from({ length: 60 }, (_, i) => Math.floor(i / 6) + (i % 6) * 10)

function parse(value: string): [number, number] {
  const [h, m] = (value || '07:00').split(':').map(Number)
  return [isNaN(h) ? 7 : h, isNaN(m) ? 0 : m]
}

function format24(h24: number, minute: number): string {
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

// ── 피커 그리드 (모달 내부) ──────────────────────────────────
function PickerGrid({
  h24, minute, onHourChange, onMinuteChange
}: {
  h24: number
  minute: number
  onHourChange: (h24: number) => void
  onMinuteChange: (m: number) => void
}) {
  const { t } = useTranslation()
  const isPM = h24 >= 12
  const h12  = h24 % 12 || 12

  const selectHour = (hour: number, pm: boolean) => {
    const h = pm ? (hour === 12 ? 12 : hour + 12) : (hour === 12 ? 0 : hour)
    onHourChange(h)
  }

  const cell = 'flex items-center justify-center text-xs rounded cursor-pointer select-none transition-colors'
  const active   = 'bg-accent text-white font-bold'
  const inactive = 'text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
  const divider  = 'border-gray-200 dark:border-gray-600'

  return (
    <div className={`flex border ${divider} rounded-lg overflow-hidden bg-white dark:bg-gray-800 text-sm`}>

      {/* ── 오전 / 오후 시간 ─────────────── */}
      <div className={`flex-shrink-0 border-r ${divider}`}>
        {/* 헤더 */}
        <div className={`flex border-b ${divider}`}>
          <div className={`w-9 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-1.5 border-r ${divider}`}>
            {t('timePicker.am')}
          </div>
          <div className="w-9 text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-1.5">
            {t('timePicker.pm')}
          </div>
        </div>
        <div className="flex">
          {/* 오전 열 */}
          <div className={`flex flex-col border-r ${divider}`}>
            {HOURS_12.map((h) => (
              <button key={`am-${h}`} type="button"
                onClick={() => selectHour(h, false)}
                className={`${cell} w-9 h-7 ${!isPM && h === h12 ? active : inactive}`}
              >{h}</button>
            ))}
          </div>
          {/* 오후 열 */}
          <div className="flex flex-col">
            {HOURS_12.map((h) => (
              <button key={`pm-${h}`} type="button"
                onClick={() => selectHour(h, true)}
                className={`${cell} w-9 h-7 ${isPM && h === h12 ? active : inactive}`}
              >{h}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── 분 그리드 ───────────────────── */}
      <div className="flex flex-col flex-1">
        <div className={`text-center text-xs font-semibold text-gray-500 dark:text-gray-400 py-1.5 border-b ${divider}`}>
          {t('timePicker.minute')}
        </div>
        <div className="grid p-1 gap-0.5" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
          {MINUTE_VALUES.map((m) => (
            <button key={m} type="button"
              onClick={() => onMinuteChange(m)}
              className={`${cell} h-7 ${m === minute ? active : inactive}`}
            >
              {String(m).padStart(2, '0')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── 메인 컴포넌트 ──────────────────────────────────────────────
export default function TimePicker({ value, onChange }: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)

  // 다이얼로그 내 임시 상태 (닫기 전까지 원본에 반영 안 됨)
  const [h24, minute] = parse(value)
  const [tmpH, setTmpH] = useState(h24)
  const [tmpM, setTmpM] = useState(minute)

  // 표시 형식: 로케일별 어순 처리 ({{ampm}} {{time}} 또는 {{time}} {{ampm}})
  const toDisplay = (h24: number, minute: number): string => {
    const isPM = h24 >= 12
    const h12 = h24 % 12 || 12
    const time = `${h12}:${String(minute).padStart(2, '0')}`
    const ampm = t(isPM ? 'timePicker.pm' : 'timePicker.am')
    return t('timePicker.displayFormat', { ampm, time })
  }

  const openDialog = () => {
    const [ch, cm] = parse(value)
    setTmpH(ch)
    setTmpM(cm)
    setOpen(true)
  }

  const confirm = () => {
    onChange(format24(tmpH, tmpM))
    setOpen(false)
  }

  const cancel = () => setOpen(false)

  return (
    <>
      {/* ── 트리거: 시간 표시 + 시계 아이콘 ── */}
      <div className="flex items-center bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden shadow-sm focus-within:ring-2 focus-within:ring-accent/40">
        <span className="flex-1 px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 select-none">
          {toDisplay(h24, minute)}
        </span>
        <button
          type="button"
          onClick={openDialog}
          className="px-3 py-2.5 text-gray-400 hover:text-accent dark:hover:text-accent transition-colors border-l border-gray-200 dark:border-gray-600"
          aria-label={t('timePicker.ariaLabel')}
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>

      {/* ── 시간 선택 다이얼로그 (Portal) ─── */}
      {open && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 w-auto mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent" />
                {t('timePicker.title')}
              </span>
              <span className="text-base font-bold text-accent tabular-nums">
                {toDisplay(tmpH, tmpM)}
              </span>
            </div>

            {/* 피커 그리드 */}
            <PickerGrid
              h24={tmpH}
              minute={tmpM}
              onHourChange={setTmpH}
              onMinuteChange={setTmpM}
            />

            {/* 버튼 */}
            <div className="flex justify-end gap-2 mt-3">
              <button
                type="button"
                onClick={cancel}
                className="px-4 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                {t('timePicker.cancel')}
              </button>
              <button
                type="button"
                onClick={confirm}
                className="px-4 py-1.5 text-sm rounded-lg bg-accent text-white hover:bg-accent/90 transition-colors font-medium"
              >
                {t('timePicker.confirm')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
