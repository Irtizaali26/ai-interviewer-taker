import { useCallback, useEffect, useRef, useState } from "react"

export const PLAYBACK_RATES = [1, 1.25, 1.5, 2]

/**
 * Playback clock for session replay. With a recording, the <audio> element is
 * the clock; without one (or if it fails to load) a virtual clock advances the
 * same timeline, so transcript highlighting works either way.
 *
 * Attach `audioRef` to an <audio> element when `recordingUrl` is set.
 * @param {{ durationSec: number, recordingUrl: string|null }} options
 */
export function useReplayPlayback({ durationSec, recordingUrl }) {
  const audioRef = useRef(null)
  const frameRef = useRef(0)
  const lastTickRef = useRef(0)
  const timeRef = useRef(0)

  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRateState] = useState(1)
  const [audioFailed, setAudioFailed] = useState(false)
  const [audioDuration, setAudioDuration] = useState(0)

  const usesAudio = Boolean(recordingUrl) && !audioFailed
  const duration = Math.max(durationSec ?? 0, usesAudio ? audioDuration : 0)

  const updateTime = useCallback((next) => {
    timeRef.current = next
    setTime(next)
  }, [])

  // One animation-frame loop for both modes: read the audio clock, or advance
  // the virtual one by the elapsed wall time × playback rate.
  useEffect(() => {
    if (!playing) return undefined
    lastTickRef.current = performance.now()

    const tick = (now) => {
      const audio = audioRef.current
      if (usesAudio && audio) {
        updateTime(audio.currentTime)
      } else {
        const next = timeRef.current + ((now - lastTickRef.current) / 1000) * rate
        if (next >= duration) {
          updateTime(duration)
          setPlaying(false)
          return
        }
        updateTime(next)
      }
      lastTickRef.current = now
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameRef.current)
  }, [playing, usesAudio, rate, duration, updateTime])

  // Wire the audio element's own events (end, load errors, metadata).
  useEffect(() => {
    const audio = audioRef.current
    if (!usesAudio || !audio) return undefined

    const onEnded = () => setPlaying(false)
    const onError = () => {
      console.warn("[replay] recording could not be loaded — using the timeline clock")
      setAudioFailed(true)
      setPlaying(false)
    }
    const onMeta = () => {
      if (Number.isFinite(audio.duration)) setAudioDuration(audio.duration)
    }
    audio.addEventListener("ended", onEnded)
    audio.addEventListener("error", onError)
    audio.addEventListener("loadedmetadata", onMeta)
    return () => {
      audio.removeEventListener("ended", onEnded)
      audio.removeEventListener("error", onError)
      audio.removeEventListener("loadedmetadata", onMeta)
    }
  }, [usesAudio])

  const play = useCallback(async () => {
    const audio = audioRef.current
    if (timeRef.current >= duration - 0.05) {
      updateTime(0)
      if (audio) audio.currentTime = 0
    }
    if (usesAudio && audio) {
      try {
        audio.playbackRate = rate
        await audio.play()
      } catch (err) {
        console.warn("[replay] audio playback blocked", err)
        setAudioFailed(true)
      }
    }
    setPlaying(true)
  }, [duration, usesAudio, rate, updateTime])

  const pause = useCallback(() => {
    audioRef.current?.pause()
    setPlaying(false)
  }, [])

  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play])

  const seek = useCallback(
    (sec) => {
      const next = Math.min(Math.max(0, sec), duration)
      if (usesAudio && audioRef.current) audioRef.current.currentTime = next
      updateTime(next)
    },
    [duration, usesAudio, updateTime],
  )

  const skip = useCallback((delta) => seek(timeRef.current + delta), [seek])

  const setRate = useCallback((next) => {
    setRateState(next)
    if (audioRef.current) audioRef.current.playbackRate = next
  }, [])

  return { audioRef, time, duration, playing, rate, usesAudio, audioFailed, play, pause, toggle, seek, skip, setRate }
}
