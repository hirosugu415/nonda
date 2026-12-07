import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, IconButton, Snackbar, Stack, TextField, Typography,
} from '@mui/material'
import SettingsIcon from '@mui/icons-material/Settings'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import { api } from '../api.ts'
import { useStatus } from '../useStatus.ts'
import { formatDate, formatTime } from '../time.ts'
import { unsubscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'
import HistoryList from '../components/HistoryList.tsx'
import NotificationCard from '../components/NotificationCard.tsx'
import TimesEditor, { normalizeTimes } from '../components/TimesEditor.tsx'

type Props = { state: Extract<LocalState, { mode: 'patient' }>; onChange: (s: LocalState | null) => void }

export default function PatientHome({ state, onChange }: Props) {
  const { data, setData, error, loading, reload } = useStatus({ userId: state.userId })
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState<string>()
  const [settingsOpen, setSettingsOpen] = useState(false)

  // 通知から開かれた場合
  useEffect(() => {
    const url = new URL(location.href)
    if (url.searchParams.get('from') === 'notification') {
      setToast('お薬の時間です')
      url.searchParams.delete('from')
      history.replaceState(null, '', url.toString())
    }
  }, [])

  // 楽観的更新：押した瞬間に画面を「飲んだ」にし、通信は裏で行う（失敗したら元に戻す）
  const take = async () => {
    if (!data) return
    const before = data
    const optimistic = { ...data.today, taken: true, takenAt: new Date().toISOString() }
    setData({ ...data, today: optimistic, history: data.history.map((d) => (d.date === optimistic.date ? optimistic : d)) })
    try {
      await api.take(state.userId)
    } catch (e) {
      setData(before)
      setToast(`記録できませんでした：${(e as Error).message}`)
    }
  }

  const untake = async () => {
    if (!confirm('今日の記録を取り消しますか？')) return
    setBusy(true)
    try {
      await api.untake(state.userId)
      await reload()
    } catch (e) {
      setToast((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>{state.name} さん</Typography>
        <IconButton aria-label="設定" onClick={() => setSettingsOpen(true)}><SettingsIcon /></IconButton>
      </Stack>

      {error && <Alert severity="error" action={<Button onClick={reload}>再読込</Button>}>{error}</Alert>}

      <Card sx={{ textAlign: 'center' }}>
        <CardContent sx={{ py: 4 }}>
          {!data ? (
            <CircularProgress />
          ) : (
            <Stack spacing={2} sx={{ alignItems: 'center' }}>
              <Typography color="text.secondary">{formatDate(data.today.date)} のお薬</Typography>
              {data.today.taken ? (
                <>
                  <CheckCircleIcon color="success" sx={{ fontSize: 120 }} />
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>今日は飲みました</Typography>
                  <Typography color="text.secondary">{formatTime(data.today.takenAt)} に記録</Typography>
                  <Button size="small" color="inherit" onClick={untake} disabled={busy}>記録を取り消す</Button>
                </>
              ) : (
                <Button
                  variant="contained"
                  onClick={take}
                  disabled={busy || loading}
                  sx={{ width: 220, height: 220, borderRadius: '50%', fontSize: 40, boxShadow: 8 }}
                >
                  {busy ? <CircularProgress color="inherit" /> : '飲んだ！'}
                </Button>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      {data && (
        <Card>
          <CardContent>
            <Typography gutterBottom sx={{ fontWeight: 700 }}>通知の時刻</Typography>
            <Stack direction="row" spacing={1}>
              {data.times.map((t, i) => <Chip key={t} label={`${i + 1}回目 ${t}`} />)}
            </Stack>
          </CardContent>
        </Card>
      )}

      {data?.shareCode && (
        <Card>
          <CardContent>
            <Typography sx={{ fontWeight: 700 }}>家族・彼氏との共有コード</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              相手のスマホで「家族・彼氏モード」を選び、このコードを入力してもらってください。
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: 4, fontFamily: 'monospace' }}>
                {data.shareCode}
              </Typography>
              <IconButton
                aria-label="コピー"
                onClick={() => navigator.clipboard?.writeText(data.shareCode!).then(() => setToast('コピーしました'))}
              >
                <ContentCopyIcon />
              </IconButton>
            </Stack>
          </CardContent>
        </Card>
      )}

      <NotificationCard who={{ role: 'patient', userId: state.userId }} />
      {data && <HistoryList history={data.history} />}

      {data && (
        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          initialName={data.name}
          initialTimes={data.times}
          onSave={async (name, times) => {
            await api.update(state.userId, name, times)
            onChange({ ...state, name })
            await reload()
            setToast('保存しました')
          }}
          onReset={async () => {
            const endpoint = await unsubscribePush().catch(() => null)
            if (endpoint) await api.unsubscribe(endpoint).catch(() => {})
            onChange(null)
          }}
        />
      )}

      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast(undefined)} message={toast} />
    </Stack>
  )
}

function SettingsDialog(props: {
  open: boolean
  onClose: () => void
  initialName: string
  initialTimes: string[]
  onSave: (name: string, times: string[]) => Promise<void>
  onReset: () => Promise<void>
}) {
  const [name, setName] = useState(props.initialName)
  const [times, setTimes] = useState(props.initialTimes)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (props.open) {
      setName(props.initialName); setTimes(props.initialTimes); setError(undefined)
    }
  }, [props.open, props.initialName, props.initialTimes])

  const save = async () => {
    const n = normalizeTimes(times)
    if (!n.ok) return setError(n.error)
    setBusy(true)
    try {
      await props.onSave(name.trim() || 'わたし', n.times)
      props.onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={props.open} onClose={props.onClose} fullWidth>
      <DialogTitle>設定</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField label="お名前" value={name} onChange={(e) => setName(e.target.value)} />
          <Box>
            <Typography gutterBottom sx={{ fontWeight: 700 }}>通知する時刻</Typography>
            <TimesEditor times={times} onChange={setTimes} />
          </Box>
          {error && <Alert severity="error">{error}</Alert>}
          <Button
            color="error"
            onClick={() => {
              if (confirm('この端末の設定を初期化して最初の画面に戻りますか？（スプレッドシートの記録は残ります）')) props.onReset()
            }}
          >
            この端末の設定を初期化
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={props.onClose}>キャンセル</Button>
        <Button variant="contained" onClick={save} disabled={busy}>保存</Button>
      </DialogActions>
    </Dialog>
  )
}
