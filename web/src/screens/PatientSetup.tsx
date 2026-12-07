import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import TimesEditor, { normalizeTimes } from '../components/TimesEditor.tsx'
import { api } from '../api.ts'
import { subscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'

export default function PatientSetup({ onDone, onBack }: { onDone: (s: LocalState) => void; onBack: () => void }) {
  const [name, setName] = useState('')
  const [times, setTimes] = useState(['08:00', '20:00'])
  const [vapidKey, setVapidKey] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  // 通知許可はタップ直後に出す必要があるので、鍵は先に取得しておく
  useEffect(() => {
    api.vapidPublicKey().then((r) => setVapidKey(r.key)).catch((e) => setError(`サーバーに接続できません: ${e.message}`))
  }, [])

  const start = async () => {
    const n = normalizeTimes(times)
    if (!n.ok) return setError(n.error)
    setBusy(true); setError(undefined)

    // 1) 通知の許可（失敗しても記録機能は使えるので続行）
    let sub: PushSubscriptionJSON | undefined
    let pushError: string | undefined
    try {
      if (!vapidKey) throw new Error('通知の準備ができていません')
      sub = await subscribePush(vapidKey)
    } catch (e) {
      pushError = (e as Error).message
    }

    // 2) 登録
    try {
      const displayName = name.trim() || 'わたし'
      const { userId } = await api.register(displayName, n.times)
      if (sub) await api.subscribe({ role: 'patient', userId }, sub)
      if (pushError) alert(`登録しました。ただし通知はオンになっていません：\n${pushError}`)
      onDone({ mode: 'patient', userId, name: displayName })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Stack spacing={3}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ alignSelf: 'flex-start' }}>戻る</Button>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>はじめの設定</Typography>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <TextField label="お名前（家族の画面に表示されます）" value={name} onChange={(e) => setName(e.target.value)} />
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Typography gutterBottom sx={{ fontWeight: 700 }}>通知する時刻</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            1回目で記録がなければ2回目、それでもなければ3回目の通知が届きます。
          </Typography>
          <TimesEditor times={times} onChange={setTimes} />
        </CardContent>
      </Card>
      {error && <Alert severity="error">{error}</Alert>}
      <Button size="large" variant="contained" onClick={start} disabled={busy} sx={{ py: 1.5 }}>
        通知を許可してはじめる
      </Button>
    </Stack>
  )
}
