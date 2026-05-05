import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AlarmAudio, BuiltinAudio } from '@shared/types'
import { useAudioPlayer } from '../hooks/useAudioPlayer'

interface Props {
  audio: AlarmAudio
  onChange: (audio: AlarmAudio) => void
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

      {/* ── 음원 선택 + 재생 버튼 ─────────────────────────
           버튼을 border 컨테이너 안에 통합해 오른쪽 넘침 방지 */}
      <div className="flex items-stretch bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#005FB8]/30 focus-within:border-[#005FB8] shadow-sm">

        {/* 음악 아이콘 */}
        <div className="flex items-center pl-3 pr-1 text-gray-400 shrink-0 pointer-events-none">
          <IconMusic />
        </div>

        {/* 드롭다운 — flex-1 min-w-0 로 select 가 컨테이너를 밀지 않음 */}
        <select
          value={selectedValue}
          onChange={(e) => handleSourceChange(e.target.value)}
          className="flex-1 min-w-0 py-2.5 pl-1 pr-2 bg-transparent border-0 outline-none appearance-none text-sm font-medium text-gray-800 dark:text-gray-100 cursor-pointer"
        >
          {builtins.map((b) => (
            <option key={b.id} value={b.id}>
              {i18n.language === 'ko' ? b.labelKo : b.labelEn}
            </option>
          ))}
          <option value={CUSTOM_ID}>
            {isCustom && customFileName ? customFileName : t('audio.customFile')}
          </option>
        </select>

        {/* 구분선 */}
        <div className="self-stretch w-px bg-gray-200 dark:bg-gray-600 shrink-0" />

        {/* 재생/정지 버튼 — 컨테이너 안에 있어 절대로 오른쪽으로 벗어나지 않음 */}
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
          <select
            value={audio.repeatCount}
            onChange={(e) =>
              onChange({
                ...audio,
                repeatCount:
                  e.target.value === 'infinite' ? 'infinite' : parseInt(e.target.value, 10)
              })
            }
            className="fluent-input cursor-pointer text-sm"
          >
            {REPEAT_OPTIONS.map((opt) => (
              <option key={String(opt.value)} value={opt.value}>
                {t(opt.label)}
              </option>
            ))}
          </select>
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
        <label className="relative inline-flex items-center cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={audio.fadeIn}
            onChange={(e) => onChange({ ...audio, fadeIn: e.target.checked })}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-300 dark:bg-gray-600 rounded-full peer peer-checked:bg-[#005FB8] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
        </label>
      </div>

    </div>
  )
}
