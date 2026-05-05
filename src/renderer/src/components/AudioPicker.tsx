import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FolderOpen, Play, Square } from 'lucide-react'
import { AlarmAudio } from '@shared/types'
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

export default function AudioPicker({ audio, onChange }: Props) {
  const { t } = useTranslation()
  const [previewing, setPreviewing] = useState(false)
  const player = useAudioPlayer()

  async function pickFile() {
    const path = await window.api.audio.pickFile()
    if (path) onChange({ ...audio, filePath: path })
  }

  function togglePreview() {
    if (previewing) {
      player.stop()
      setPreviewing(false)
    } else {
      player.play({ ...audio, repeatCount: 1 })
      setPreviewing(true)
      // 파일 길이를 모르므로 10초 후 자동 정지
      setTimeout(() => setPreviewing(false), 10000)
    }
  }

  const fileName = audio.filePath ? audio.filePath.split(/[\\/]/).pop() : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button type="button" onClick={pickFile} className="fluent-btn-secondary flex items-center gap-2">
          <FolderOpen className="w-4 h-4" />
          {t('audio.pick')}
        </button>
        {audio.filePath && (
          <button type="button" onClick={togglePreview} className="fluent-btn-ghost p-2" title={t('audio.preview')}>
            {previewing ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        )}
        <span className="text-sm text-gray-500 truncate max-w-[200px]">
          {fileName ?? t('audio.noFile')}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('audio.repeat')}</label>
        <div className="flex gap-2 flex-wrap">
          {REPEAT_OPTIONS.map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange({ ...audio, repeatCount: opt.value })}
              className={`px-3 py-1 rounded text-sm transition-colors ${
                audio.repeatCount === opt.value
                  ? 'bg-accent text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {t(opt.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {t('audio.volume')}: {audio.volume}%
        </label>
        <input
          type="range"
          min={0}
          max={100}
          value={audio.volume}
          onChange={(e) => onChange({ ...audio, volume: parseInt(e.target.value, 10) })}
          className="w-full accent-accent"
        />
      </div>

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={audio.fadeIn}
          onChange={(e) => onChange({ ...audio, fadeIn: e.target.checked })}
          className="accent-accent"
        />
        <span className="text-sm text-gray-700 dark:text-gray-300">{t('audio.fadeIn')}</span>
      </label>
    </div>
  )
}
