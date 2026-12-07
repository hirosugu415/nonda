import { useEffect, useState } from 'react'
import { Alert, Button, Card, CardContent, Stack, TextField, Typography } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { api } from '../api.ts'
import { subscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'

export default function FamilySetup({ onDone, onBack }: { onDone: (s: LocalState) => void; onBack: () => void }) {
  const [code, setCode] = useState('')
  const [vapidKey, setVapidKey] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    api.vapidPublicKey().then((r) => setVapidKey(r.key)).catch((e) => setError(`サーバーに接続できません: ${e.message}`))
  }, [])

  const start = async () => {
    const shareCode = code.trim().toUpperCase()
    if (!shareCode) return setError('共有コードを入力してください')
    setBusy(true); setError(undefined)

    // 通知許可はタップ直後に出す（iPhone対策）
    let sub: PushSubscriptionJSON | undefined
    let pushError: string | undefined
    try {
      if (!vapidKey) throw new Error('通知の準備ができていません')
      sub = await subscribePush(vapidKey)
    } catch (e) {
      pushError = (e as Error).message
    }

    try {
      const status = await api.status({ shareCode })
      if (sub) await api.subscribe({ role: 'family', shareCode }, sub)
      if (pushError) alert(`登録しました。ただし通知はオンになっていません：\n${pushError}`)
      onDone({ mode: 'family', shareCode, patientName: status.name })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Stack spacing={3}>
      <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ alignSelf: 'flex-start' }}>戻る</Button>
      <Typography variant="h5" sx={{ fontWeight: 800 }}>パートナーモード</Typography>
      <Card>
        <CardContent>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              お薬を飲む人のアプリに表示されている「共有コード」を入力してください。
              2回目以降の通知時刻になってもまだ記録がないと、あなたにも通知が届きます。
            </Typography>
            <TextField
              label="共有コード"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              slotProps={{ htmlInput: { style: { textTransform: 'uppercase', letterSpacing: 4, fontSize: 24 }, autoCapitalize: 'characters' } }}
            />
          </Stack>
        </CardContent>
      </Card>
      {error && <Alert severity="error">{error}</Alert>}
      <Button size="large" variant="contained" onClick={start} disabled={busy} sx={{ py: 1.5 }}>
        通知を許可してはじめる
      </Button>
    </Stack>
  )
}
