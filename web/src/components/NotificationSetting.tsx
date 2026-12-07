import { useEffect, useState } from 'react'
import { Alert, Box, Button, Stack, Typography } from '@mui/material'
import { api } from '../api.ts'
import { currentSubscription, isIOS, isStandalone, subscribePush } from '../push.ts'

type Who = { role: 'patient'; userId: string } | { role: 'family'; shareCode: string }

/** 設定画面内の通知オン／再設定 */
export default function NotificationSetting({ who }: { who: Who }) {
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

  return (
    <Stack spacing={1.5}>
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            width: 8, height: 8, borderRadius: '50%', mr: 1.25,
            bgcolor: subscribed ? 'primary.main' : 'text.disabled',
            boxShadow: subscribed ? '0 0 0 4px rgba(13,148,136,.15)' : 'none',
          }}
        />
        <Typography sx={{ fontWeight: 700, flex: 1 }}>{subscribed ? 'オン' : 'オフ'}</Typography>
        <Button size="small" variant={subscribed ? 'outlined' : 'contained'} onClick={enable} disabled={busy}>
          {subscribed ? '再設定' : 'オンにする'}
        </Button>
      </Stack>
      {isIOS() && !isStandalone() && (
        <Alert severity="info">共有ボタン →「ホーム画面に追加」して、アイコンから開くと通知を使えます。</Alert>
      )}
      {msg && <Alert severity={msg.type}>{msg.text}</Alert>}
    </Stack>
  )
}
