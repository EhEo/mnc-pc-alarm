import { useRef, useCallback, useEffect } from 'react'
import { AlarmAudio } from '@shared/types'

interface UseAudioPlayerReturn {
  play: (audio: AlarmAudio, onComplete?: () => void) => void
  stop: () => void
}

export function useAudioPlayer(): UseAudioPlayerReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const playCountRef = useRef(0)
  const audioConfigRef = useRef<AlarmAudio | null>(null)
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const stop = useCallback(() => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current)
      fadeIntervalRef.current = null
    }
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
      audioRef.current = null
    }
    playCountRef.current = 0
    audioConfigRef.current = null
  }, [])

  const resolveFileUrl = useCallback(async (filePath: string): Promise<string> => {
    if (filePath.startsWith('builtin://')) {
      const absPath = await window.api.audio.resolveBuiltinPath(filePath)
      // main 프로세스가 절대경로를 반환 — file:// URL로 변환
      const normalized = absPath.replace(/\\/g, '/')
      return normalized.startsWith('/') ? `file://${normalized}` : `file:///${normalized}`
    }
    // 사용자 지정 파일: 기존 방식 유지
    const normalized = filePath.replace(/\\/g, '/')
    return normalized.startsWith('/') ? `file://${normalized}` : `file:///${normalized}`
  }, [])

  const playOnce = useCallback(async (audio: AlarmAudio, onEnd: () => void) => {
    const fileUrl = await resolveFileUrl(audio.filePath)
    const el = new Audio(fileUrl)
    el.volume = audio.fadeIn ? 0 : audio.volume / 100
    audioRef.current = el

    if (audio.fadeIn) {
      // 5초 동안 볼륨을 0 → target으로 올림
      const target = audio.volume / 100
      const step = target / 50 // 100ms 간격으로 50회
      fadeIntervalRef.current = setInterval(() => {
        if (!audioRef.current) return
        const next = Math.min(audioRef.current.volume + step, target)
        audioRef.current.volume = next
        if (next >= target && fadeIntervalRef.current) {
          clearInterval(fadeIntervalRef.current)
          fadeIntervalRef.current = null
        }
      }, 100)
    }

    el.onended = onEnd
    el.onerror = onEnd
    el.play().catch(onEnd)
  }, [resolveFileUrl])

  const play = useCallback(
    (audio: AlarmAudio, onComplete?: () => void) => {
      stop()
      audioConfigRef.current = audio
      playCountRef.current = 0

      const handleEnd = () => {
        playCountRef.current += 1
        const cfg = audioConfigRef.current
        if (!cfg) return

        const shouldRepeat =
          cfg.repeatCount === 'infinite' ||
          playCountRef.current < (cfg.repeatCount as number)

        if (shouldRepeat) {
          playOnce(cfg, handleEnd)
        } else {
          stop()
          // 무한 반복이 아닌 경우에만 호출됨 (자연 종료)
          onComplete?.()
        }
      }

      playOnce(audio, handleEnd)
    },
    [stop, playOnce]
  )

  // 컴포넌트 언마운트 시 정리
  useEffect(() => () => stop(), [stop])

  return { play, stop }
}
