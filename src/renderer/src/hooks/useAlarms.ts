import { useEffect } from 'react'
import { useAlarmStore } from '../stores/alarmStore'

export function useAlarms(): ReturnType<typeof useAlarmStore> {
  const store = useAlarmStore()

  useEffect(() => {
    store.fetchAlarms()
  }, [])

  return store
}
