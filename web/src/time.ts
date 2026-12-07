export const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
// Worker の定期実行が 5 分おきなので、分は 5 分刻み
export const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

export function formatTime(iso?: string) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tokyo' })
}

export function formatDate(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const w = '日月火水木金土'[date.getUTCDay()]
  return `${m}/${d}(${w})`
}

/** 日本時間の今日 YYYY-MM-DD */
export function todayJST() {
  return new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10)
}

/** YYYY-MM を n か月ずらす */
export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

/** ISO → 日本時間の HH:MM */
export function hhmm(iso?: string) {
  if (!iso) return ''
  return new Date(new Date(iso).getTime() + 9 * 3600_000).toISOString().slice(11, 16)
}
