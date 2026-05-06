import React, { useState, useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import { AlarmAudio, BuiltinAudio } from '@shared/types'
import { useAudioPlayer } from '../hooks/useAudioPlayer'

interface Props {
  audio: AlarmAudio
  onChange: (audio: AlarmAudio) => void
}

interface DropdownOption {
  value: string
  label: string
}

/** 다크모드를 올바르게 지원하는 커스텀 드롭다운 */
function CustomSelect({
  value,
  options,
  onChange,
  className,
}: {
  value: string
  options: DropdownOption[]
  onChange: (v: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)

  const selected = options.find((o) => o.value === value)

  const openDropdown = () => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      setPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
    setOpen(true)
  }

  const select = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openDropdown}
        className={`flex items-center justify-between gap-2 w-full px-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent/40 ${className ?? ''}`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </button>

      {open && ReactDOM.createPortal(
        <>
          <div className="fixed inset-0 z-[9998]" onClick={() => setOpen(false)} />
          <ul
            className="fixed z-[9999] bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl py-1 overflow-y-auto"
            style={{ top: pos.top, left: pos.left, width: pos.width, maxHeight: 240 }}
          >
            {options.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  onClick={() => select(opt.value)}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                    opt.value === value
                      ? 'text-accent font-semibold bg-accent/10 dark:bg-accent/20'
                      : 'text-gray-800 dark:text-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              </li>
            ))}
          </ul>
        </>,
        document.body
      )}
    </>
  )
}

const REPEAT_OPTIONS: Array<{ label: string; value: number | 'infinite' }> = [
  { label: 'audio.repeatOnce', value: 1 },
  { label: 'audio.repeat3', value: 3 },
  { label: 'audio.repeat5', value: 5 },
  { label: 'audio.repeat10', value: 10 },
  { label: 'audio.repeatInfinite', value: 'infinite' }
]

const CUSTOM_ID = 'custom'

const IconMusic = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </svg>
)

const IconPlay = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
    <path d="M5 3l14 9-14 9V3z" />
  </svg>
)

const IconStop = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <rect x="6" y="6" width="12" height="12" rx="1" />
  </svg>
)

const IconVolumeLow = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 shrink-0">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
  </svg>
)

const IconVolumeHigh = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-400 shrink-0">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
  </svg>
)

export default function AudioPicker({ audio, onChange }: Props) {
  const { t, i18n } = useTranslation()
  const [builtins, setBuiltins] = useState<BuiltinAudio[]>([])
  const [previewing, setPreviewing] = useState(false)
  const player = useAudioPlayer()

  useEffect(() => {
    window.api.audio.getBuiltins().then(setBuiltins)
  }, [])

  const isCustom = audio.filePath !== '' && !audio.filePath.startsWith('builtin://')
  const selectedValue = isCustom ? CUSTOM_ID : (audio.filePath || '')
  const customFileName = isCustom ? audio.filePath.split(/[\\/]/).pop() : null

  // 음원 드롭다운 옵션
  const audioOptions: DropdownOption[] = [
    ...builtins.map((b) => ({
      value: b.id,
      label: i18n.language === 'ko' ? b.labelKo : b.labelEn,
    })),
    {
      value: CUSTOM_ID,
      label: isCustom && customFileName ? customFileName : t('audio.customFile'),
    },
  ]

  // 반복 횟수 드롭다운 옵션
  const repeatOptions: DropdownOption[] = REPEAT_OPTIONS.map((opt) => ({
    value: String(opt.value),
    label: t(opt.label),
  }))

  function handleSourceChange(value: string) {
    if (value === CUSTOM_ID) {
      window.api.audio.pickFile().then((path) => {
        if (path) {
          player.stop()
          setPreviewing(false)
          onChange({ ...audio, filePath: path })
        }
      })
    } else {
      const b = builtins.find((x) => x.id === value)
      if (b) {
        player.stop()
        setPreviewing(false)
        onChange({ ...audio, filePath: b.id })
      }
    }
  }

  function togglePreview() {
    if (previewing) {
      player.stop()
      setPreviewing(false)
    } else {
      player.play({ ...audio, repeatCount: 1 })
      setPreviewing(true)
      setTimeout(() => setPreviewing(false), 10_000)
    }
  }

  return (
    <div className="flex flex-col gap-5 mt-2">

      {/* ── 음원 선택 + 재생 버튼 ─────────────────────────── */}
      <div className="flex items-stretch bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#005FB8]/30 focus-within:border-[#005FB8] shadow-sm">

        {/* 음악 아이콘 */}
        <div className="flex items-center pl-3 pr-1 text-gray-400 shrink-0 pointer-events-none">
          <IconMusic />
        </div>

        {/* 커스텀 드롭다운 — border/bg 없이 내부에 녹아듦 */}
        <CustomSelect
          value={selectedValue}
          options={audioOptions}
          onChange={handleSourceChange}
          className="flex-1 min-w-0 !border-0 !rounded-none !bg-transparent !ring-0 !shadow-none"
        />

        {/* 구분선 */}
        <div className="self-stretch w-px bg-gray-200 dark:bg-gray-600 shrink-0" />

        {/* 재생/정지 버튼 */}
        <button
          type="button"
          onClick={togglePreview}
          disabled={!audio.filePath}
          title={t('audio.preview')}
          className="flex items-center justify-center w-12 shrink-0 bg-[#005FB8] hover:bg-[#004ea3] active:bg-[#003d80] text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {previewing ? <IconStop /> : <IconPlay />}
        </button>
      </div>

      {/* ── 반복 횟수 + 볼륨 ────────────────────────────── */}
      <div className="flex gap-4">
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {t('audio.repeat')}
          </label>
          <CustomSelect
            value={String(audio.repeatCount)}
            options={repeatOptions}
            onChange={(v) =>
              onChange({
                ...audio,
                repeatCount: v === 'infinite' ? 'infinite' : parseInt(v, 10),
              })
            }
          />
        </div>

        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {t('audio.volume')} {audio.volume}%
          </label>
          <div className="flex items-center gap-2 h-[38px]">
            <IconVolumeLow />
            <input
              type="range"
              min={0}
              max={100}
              value={audio.volume}
              onChange={(e) => onChange({ ...audio, volume: parseInt(e.target.value, 10) })}
              className="flex-1 min-w-0 accent-[#005FB8]"
            />
            <IconVolumeHigh />
          </div>
        </div>
      </div>

      {/* ── 페이드인 토글 ───────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {t('audio.fadeIn')}
          </span>
          <span className="text-xs text-gray-400 dark:text-gray-500">
            {t('audio.fadeInDesc')}
          </span>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={audio.fadeIn}
          onClick={() => onChange({ ...audio, fadeIn: !audio.fadeIn })}
          className="w-12 h-7 rounded-full transition-colors duration-200 relative flex-shrink-0"
          style={{ backgroundColor: audio.fadeIn ? '#0095FF' : '#4B5563' }}
        >
          <span
            className="absolute top-[3px] w-[22px] h-[22px] bg-white rounded-full shadow-md transition-transform duration-200"
            style={{ left: 3, transform: audio.fadeIn ? 'translateX(20px)' : 'translateX(0px)' }}
          />
        </button>
      </div>

    </div>
  )
}
