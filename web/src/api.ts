// Cloudflare Worker の API を呼ぶ関数群
import type { PillConfig } from '../../shared/pill.ts'
export const API_URL = (import.meta.env.VITE_API_URL as string).replace(/\/$/, '')

export interface DayRecord {
  date: string // YYYY-MM-DD
  taken: boolean
  takenAt?: string // ISO
}

export interface StatusResponse {
  name: string
  times: string[] // "HH:MM"
  shareCode?: string // 本人にのみ返る
  pill?: PillConfig | null
  today: DayRecord
  history: DayRecord[] // 直近（今日を含む）新しい順
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string } & T
  if (!res.ok || json.ok === false) throw new Error(json.error || `通信エラー (${res.status})`)
  return json
}

export const api = {
  vapidPublicKey: () => call<{ key: string }>('/api/vapid-public-key'),
  register: (name: string, times: string[]) =>
    call<{ userId: string; shareCode: string }>('/api/patient/register', { name, times }),
  update: (userId: string, name: string, times: string[]) =>
    call<{ ok: true }>('/api/patient/update', { userId, name, times }),
  status: (who: { userId: string } | { shareCode: string }) =>
    call<StatusResponse>('/api/status', who),
  take: (userId: string) => call<{ ok: true; takenAt: string }>('/api/take', { userId }),
  /** 任意の日（今日以前）の記録を設定。time=null で削除 */
  record: (userId: string, date: string, time: string | null) =>
    call<{ ok: true; takenAt: string | null }>('/api/record', { userId, date, time }),
  setPill: (userId: string, pill: PillConfig | null) => call<{ ok: true }>('/api/pill', { userId, pill }),
  untake: (userId: string) => call<{ ok: true }>('/api/untake', { userId }),
  subscribe: (
    who: { role: 'patient'; userId: string } | { role: 'family'; shareCode: string },
    subscription: PushSubscriptionJSON,
  ) => call<{ ok: true }>('/api/subscribe', { ...who, subscription }),
  unsubscribe: (endpoint: string) => call<{ ok: true }>('/api/unsubscribe', { endpoint }),
  testPush: (subscription: PushSubscriptionJSON) =>
    call<{ ok: true }>('/api/test-push', { subscription }),
}

export const monthApi = {
  /** 指定月（YYYY-MM）の記録 { 'YYYY-MM-DD': takenAt(ISO) } */
  get: (who: { userId: string } | { shareCode: string }, month: string) =>
    call<{ month: string; records: Record<string, string> }>('/api/month', { ...who, month }),
}
