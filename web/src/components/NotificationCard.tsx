import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'
import { api } from '../api.ts'
import { currentSubscription, isIOS, isStandalone, subscribePush } from '../push.ts'

type Who = { role: 'patient'; userId: string } | { role: 'family'; shareCode: string }

/** 通知の状態表示・オン・テスト送信 */
export default function NotificationCard({ who }: { who: Who }) {
  const [subscribed, setSubscribed] = useState<boolean | null>(null)
  const [vapidKey, setVapidKey] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string }>()

  useEffect(() => {
    currentSubscription().then((s) => setSubscribed(!!s && Notification.permission === 'granted'))
    api.vapidPublicKey().then((r) => setVapidKey(r.key)).catch(() => {})
  }, [])

  const enable = async () => {
    setBusy(true); setMsg(undefined)
    try {
      const key = vapidKey ?? (await api.vapidPublicKey()).key
      const sub = await subscribePush(key)
      await api.subscribe(who, sub)
      setSubscribed(true)
      setMsg({ type: 'success', text: '通知をオンにしました' })
    } catch (e) {
      setMsg({ type: 'error', text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const test = async () => {
    setBusy(true); setMsg(undefined)
    try {
      const sub = await currentSubscription()
      if (!sub) throw new Error('通知がオンになっていません')
      // 念のためサーバー側の登録も更新しておく
      await api.subscribe(who, sub.toJSON())
      await api.testPush(sub.toJSON())
      setMsg({ type: 'success', text: 'テスト通知を送りました' })
    } catch (e) {
      setMsg({ type: 'error', text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  const needsInstall = isIOS() && !isStandalone()

  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <NotificationsActiveIcon color={subscribed ? 'primary' : 'disabled'} />
            <Typography sx={{ fontWeight: 700 }}>通知：{subscribed ? 'オン' : 'オフ'}</Typography>
          </Stack>
          {needsInstall && (
            <Alert severity="info">
              iPhone で通知を受け取るには、Safari の共有ボタン →「ホーム画面に追加」をして、
              ホーム画面のアイコンから開いてください。
            </Alert>
          )}
          {msg && <Alert severity={msg.type}>{msg.text}</Alert>}
          <Stack direction="row" spacing={1}>
            <Button variant={subscribed ? 'outlined' : 'contained'} onClick={enable} disabled={busy}>
              {subscribed ? '通知を再設定' : '通知をオンにする'}
            </Button>
            {subscribed && (
              <Button variant="text" onClick={test} disabled={busy}>テスト通知</Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}
