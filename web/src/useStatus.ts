import { useCallback, useEffect, useState } from 'react'
import { api, type StatusResponse } from './api.ts'

/** 今日の状態を取得し、アプリが前面に来た時・通知タップ時に再取得する */
export function useStatus(who: { userId: string } | { shareCode: string }) {
  const [data, setData] = useState<StatusResponse>()
  const [error, setError] = useState<string>()
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(who)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api.status(JSON.parse(key)))
      setError(undefined)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [key])

  useEffect(() => {
    reload()
    const onVisible = () => document.visibilityState === 'visible' && reload()
    const onMessage = (e: MessageEvent) => e.data?.type === 'notification-click' && reload()
    document.addEventListener('visibilitychange', onVisible)
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      navigator.serviceWorker?.removeEventListener('message', onMessage)
    }
  }, [reload])

  return { data, setData, error, loading, reload }
}
