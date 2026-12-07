import { useCallback, useEffect, useState } from 'react'
import { monthApi } from './api.ts'
import { todayJST } from './time.ts'

type Who = { userId: string } | { shareCode: string }

/** カレンダー用：月ごとの記録をキャッシュしながら取得 */
export function useMonthRecords(who: Who) {
  const [month, setMonth] = useState(() => todayJST().slice(0, 7))
  const [cache, setCache] = useState<Record<string, Record<string, string>>>({})
  const [loading, setLoading] = useState(false)
  const key = JSON.stringify(who)

  const load = useCallback(
    async (m: string) => {
      setLoading(true)
      try {
        const r = await monthApi.get(JSON.parse(key), m)
        setCache((c) => ({ ...c, [m]: r.records }))
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    },
    [key],
  )

  useEffect(() => {
    load(month)
  }, [month, load])

  /** 楽観的更新用：ある日の記録を書き換える（null で削除） */
  const patch = useCallback((date: string, takenAt: string | null) => {
    const m = date.slice(0, 7)
    setCache((c) => {
      const next = { ...(c[m] ?? {}) }
      if (takenAt) next[date] = takenAt
      else delete next[date]
      return { ...c, [m]: next }
    })
  }, [])

  return { month, setMonth, records: cache[month], loading, reload: () => load(month), patch }
}
