// のんだ - Cloudflare Worker
// ・PWA からの API リクエストを Google Apps Script（スプレッドシート）へ中継
// ・5分おきの Cron で、通知時刻になった人に「まだ飲んでいなければ」プッシュ通知
import { sendPush, type PushSubscriptionJSON, type VapidKeys } from './webpush.ts'
import { isNoDoseDay, type PillConfig } from '../../shared/pill.ts'

export interface Env {
  GAS_URL: string
  GAS_SECRET: string
  VAPID_PUBLIC_KEY: string
  VAPID_PRIVATE_KEY: string
  VAPID_SUBJECT: string
  ALLOWED_ORIGIN?: string
}

const TZ_OFFSET_MIN = 9 * 60 // 日本時間 (JST, UTC+9)
const CRON_INTERVAL_MIN = 5

// ---------- 日付ユーティリティ ----------
function jst(ms: number) {
  const d = new Date(ms + TZ_OFFSET_MIN * 60_000)
  return {
    date: d.toISOString().slice(0, 10),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  }
}
function recentDates(ms: number, days: number) {
  return Array.from({ length: days }, (_, i) => jst(ms - i * 86_400_000).date)
}
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

function validTimes(times: unknown): times is string[] {
  return (
    Array.isArray(times) &&
    times.length >= 2 &&
    times.length <= 3 &&
    times.every((t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) && toMinutes(t) % 5 === 0) &&
    new Set(times).size === times.length
  )
}

function validPill(p: any): p is PillConfig {
  const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  const isInt = (v: unknown) => Number.isInteger(v) && Math.abs(v as number) < 10_000
  return (
    p && typeof p === 'object' && isDate(p.runStart) && isInt(p.offset) && isInt(p.stock) &&
    (p.breakStart === undefined || isDate(p.breakStart)) &&
    (p.pausedFrom === undefined || isDate(p.pausedFrom)) &&
    (p.beforeBreak === undefined || (isDate(p.beforeBreak.runStart) && isInt(p.beforeBreak.offset) && isInt(p.beforeBreak.stock)))
  )
}

// ---------- GAS 呼び出し ----------
async function gas<T = any>(env: Env, action: string, params: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(env.GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ secret: env.GAS_SECRET, action, ...params }),
    redirect: 'follow',
  })
  const text = await res.text()
  let json: any
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error(`スプレッドシート側の応答が不正です (${res.status}): ${text.slice(0, 200)}`)
  }
  if (!json.ok) throw new HttpError(json.status ?? 400, json.error ?? 'エラー')
  return json as T
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

const vapidOf = (env: Env): VapidKeys => ({
  publicKey: env.VAPID_PUBLIC_KEY,
  privateKey: env.VAPID_PRIVATE_KEY,
  subject: env.VAPID_SUBJECT,
})

// ---------- HTTP API ----------
function cors(env: Env, req: Request): Record<string, string> {
  const allowed = env.ALLOWED_ORIGIN ?? '*'
  const origin = req.headers.get('Origin') ?? ''
  // カンマ区切りで複数指定可。末尾 :* でポート番号を問わない（例 http://localhost:*）
  const list = allowed.split(',').map((s) => s.trim())
  const match = list.some((a) => a === origin || (a.endsWith(':*') && new RegExp(`^${a.slice(0, -2).replace(/[.]/g, '\\.')}(:\\d+)?$`).test(origin)))
  return {
    'Access-Control-Allow-Origin': allowed === '*' ? '*' : match ? origin : list[0],
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  }
}

async function handleApi(req: Request, env: Env): Promise<unknown> {
  const url = new URL(req.url)
  const path = url.pathname
  const body: any = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
  const now = Date.now()

  switch (path) {
    case '/api/vapid-public-key':
      return { ok: true, key: env.VAPID_PUBLIC_KEY }

    case '/api/patient/register': {
      if (!validTimes(body.times)) throw new HttpError(400, '時刻の指定が不正です')
      const name = String(body.name ?? '').slice(0, 30) || 'わたし'
      return gas(env, 'registerPatient', { name, times: body.times })
    }

    case '/api/patient/update': {
      if (!validTimes(body.times)) throw new HttpError(400, '時刻の指定が不正です')
      const name = String(body.name ?? '').slice(0, 30) || 'わたし'
      return gas(env, 'updatePatient', { userId: String(body.userId ?? ''), name, times: body.times })
    }

    case '/api/status': {
      const who = body.userId ? { userId: String(body.userId) } : { shareCode: String(body.shareCode ?? '').toUpperCase() }
      const r = await gas<{ name: string; times: string[]; shareCode?: string; pill?: PillConfig | null; records: Record<string, string> }>(
        env,
        'status',
        { ...who, dates: recentDates(now, 7) },
      )
      const history = recentDates(now, 7).map((date) => ({
        date,
        taken: !!r.records[date],
        takenAt: r.records[date] || undefined,
      }))
      return { ok: true, name: r.name, times: r.times, shareCode: r.shareCode, pill: r.pill ?? null, today: history[0], history }
    }

    case '/api/month': {
      // カレンダー用：指定月（YYYY-MM）の記録
      const month = String(body.month ?? '')
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new HttpError(400, '月の指定が不正です')
      const [y, m] = month.split('-').map(Number)
      const days = new Date(Date.UTC(y, m, 0)).getUTCDate()
      const dates = Array.from({ length: days }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
      const who = body.userId ? { userId: String(body.userId) } : { shareCode: String(body.shareCode ?? '').toUpperCase() }
      const r = await gas<{ records: Record<string, string> }>(env, 'status', { ...who, dates })
      return { ok: true, month, records: r.records }
    }

    case '/api/take': {
      const takenAt = new Date(now).toISOString()
      const r = await gas<{ takenAt: string }>(env, 'take', { userId: String(body.userId ?? ''), date: jst(now).date, takenAt })
      return { ok: true, takenAt: r.takenAt }
    }

    case '/api/record': {
      // 過去日（今日を含む）の記録・修正・削除。time が null なら削除
      const date = String(body.date ?? '')
      const today = jst(now).date
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today) throw new HttpError(400, '日付が不正です')
      let takenAt: string | null = null
      if (body.time != null) {
        const time = String(body.time)
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new HttpError(400, '時刻が不正です')
        takenAt = new Date(`${date}T${time}:00+09:00`).toISOString()
      }
      return gas(env, 'setRecord', { userId: String(body.userId ?? ''), date, takenAt })
    }

    case '/api/pill': {
      const pill = body.pill as PillConfig | null
      if (pill !== null && !validPill(pill)) throw new HttpError(400, 'ピル設定が不正です')
      return gas(env, 'setPill', { userId: String(body.userId ?? ''), pill })
    }

    case '/api/untake':
      return gas(env, 'untake', { userId: String(body.userId ?? ''), date: jst(now).date })

    case '/api/subscribe': {
      const sub = body.subscription as PushSubscriptionJSON | undefined
      if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) throw new HttpError(400, '購読情報が不正です')
      if (body.role === 'patient') {
        return gas(env, 'subscribe', { role: 'patient', userId: String(body.userId ?? ''), subscription: sub })
      }
      if (body.role === 'family') {
        return gas(env, 'subscribe', { role: 'family', shareCode: String(body.shareCode ?? '').toUpperCase(), subscription: sub })
      }
      throw new HttpError(400, 'role が不正です')
    }

    case '/api/unsubscribe':
      return gas(env, 'unsubscribe', { endpoint: String(body.endpoint ?? '') })

    case '/api/test-push': {
      const sub = body.subscription as PushSubscriptionJSON | undefined
      if (!sub?.endpoint || !sub.keys) throw new HttpError(400, '購読情報が不正です')
      const r = await sendPush(sub, { title: 'テスト通知', body: '通知は正しく届いています', url: './' }, vapidOf(env))
      if (!r.ok) throw new HttpError(502, `通知の送信に失敗しました (${r.status}) ${r.text}`)
      return { ok: true }
    }

    case '/':
    case '/api/health':
      return { ok: true, service: 'nonda-worker', jst: jst(now) }
  }
  throw new HttpError(404, 'Not Found')
}

// ---------- 定期通知 ----------
interface CronState {
  users: { userId: string; name: string; times: string[]; taken: boolean; pill?: PillConfig | null }[]
  subs: { role: 'patient' | 'family'; targetUserId: string; endpoint: string; subscription: PushSubscriptionJSON }[]
}

async function runSchedule(scheduledTime: number, env: Env) {
  const { date, minutes } = jst(scheduledTime)

  const state = await gas<CronState>(env, 'cronState', { date })
  const vapid = vapidOf(env)
  const dead: string[] = []
  const jobs: Promise<void>[] = []

  for (const user of state.users) {
    if (user.taken) continue
    if (isNoDoseDay(user.pill, date)) continue // 休薬中・服用お休み中は通知しない
    const sorted = [...user.times].sort()
    sorted.forEach((t, i) => {
      const diff = (minutes - toMinutes(t) + 1440) % 1440
      if (diff >= CRON_INTERVAL_MIN) return // この回の対象ではない
      const n = i + 1
      for (const s of state.subs.filter((x) => x.targetUserId === user.userId)) {
        // 家族・彼氏への通知は2回目の時刻から
        if (s.role === 'family' && n < 2) continue
        const payload =
          s.role === 'patient'
            ? {
                title: n === 1 ? 'リマインダー' : `リマインダー（${n}回目）`,
                body: '今日のチェックがまだです',
                url: './?from=notification',
                tag: `nonda-${date}`,
              }
            : {
                title: `まだ${user.name}さんのチェックがありません`,
                body: `${t}（${n}回目）の時点で記録がありません`,
                url: './',
                tag: `nonda-family-${user.userId}-${date}`,
              }
        jobs.push(
          sendPush(s.subscription, payload, vapid, 3 * 3600)
            .then((r) => {
              if (r.status === 404 || r.status === 410) dead.push(s.endpoint)
              else if (!r.ok) console.error('push failed', r.status, r.text)
            })
            .catch((e) => console.error('push error', e)),
        )
      }
    })
  }

  await Promise.all(jobs)
  // 期限切れの購読を削除
  for (const endpoint of dead) await gas(env, 'unsubscribe', { endpoint }).catch(() => {})
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const headers = cors(env, req)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    try {
      const result = await handleApi(req, env)
      return Response.json(result, { headers })
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 500
      return Response.json({ ok: false, error: (e as Error).message }, { status, headers })
    }
  },

  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runSchedule(event.scheduledTime, env))
  },
} satisfies ExportedHandler<Env>
