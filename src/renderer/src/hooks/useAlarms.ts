import { useEffect } from 'react'
import { useAlarmStore } from '../stores/alarmStore'

export function useAlarms() {
  const store = useAlarmStore()
  const { fetchAlarms } = store

  useEffect(() => {
    fetchAlarms()
  }, [fetchAlarms])

  return store
}
