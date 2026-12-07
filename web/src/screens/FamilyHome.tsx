import { Alert, Button, Card, CardContent, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty'
import RefreshIcon from '@mui/icons-material/Refresh'
import { api } from '../api.ts'
import { useStatus } from '../useStatus.ts'
import { formatDate, formatTime } from '../time.ts'
import { unsubscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'
import HistoryList from '../components/HistoryList.tsx'
import NotificationCard from '../components/NotificationCard.tsx'

type Props = { state: Extract<LocalState, { mode: 'family' }>; onChange: (s: LocalState | null) => void }

export default function FamilyHome({ state, onChange }: Props) {
  const { data, error, loading, reload } = useStatus({ shareCode: state.shareCode })
  const name = data?.name ?? state.patientName

  const reset = async () => {
    if (!confirm('この端末の設定を初期化して最初の画面に戻りますか？')) return
    const endpoint = await unsubscribePush().catch(() => null)
    if (endpoint) await api.unsubscribe(endpoint).catch(() => {})
    onChange(null)
  }

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h5" sx={{ fontWeight: 800 }}>{name} さんの記録</Typography>
        <Button startIcon={<RefreshIcon />} onClick={reload} disabled={loading}>更新</Button>
      </Stack>

      {error && <Alert severity="error">{error}</Alert>}

      <Card sx={{ textAlign: 'center' }}>
        <CardContent sx={{ py: 4 }}>
          {!data ? (
            <CircularProgress />
          ) : (
            <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
              <Typography color="text.secondary">{formatDate(data.today.date)}</Typography>
              {data.today.taken ? (
                <>
                  <CheckCircleIcon color="success" sx={{ fontSize: 120 }} />
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>今日は飲みました</Typography>
                  <Typography color="text.secondary">{formatTime(data.today.takenAt)} に記録</Typography>
                </>
              ) : (
                <>
                  <HourglassEmptyIcon color="warning" sx={{ fontSize: 120 }} />
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>まだ記録がありません</Typography>
                </>
              )}
            </Stack>
          )}
        </CardContent>
      </Card>

      {data && (
        <Card>
          <CardContent>
            <Typography gutterBottom sx={{ fontWeight: 700 }}>通知の時刻（2回目以降、未記録ならあなたにも通知）</Typography>
            <Stack direction="row" spacing={1}>
              {data.times.map((t, i) => <Chip key={t} label={`${i + 1}回目 ${t}`} />)}
            </Stack>
          </CardContent>
        </Card>
      )}

      <NotificationCard who={{ role: 'family', shareCode: state.shareCode }} />
      {data && <HistoryList history={data.history} />}

      <Button color="error" onClick={reset}>この端末の設定を初期化</Button>
    </Stack>
  )
}
