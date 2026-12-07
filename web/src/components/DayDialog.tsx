import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material'
import { formatDate, hhmm } from '../time.ts'

type Props = {
  date: string | null
  takenAt?: string
  defaultTime: string
  note?: string
  onClose: () => void
  onSave: (date: string, time: string | null) => Promise<void>
}

/** カレンダーの日付タップ：その日の記録を付ける・時刻を直す・消す */
export default function DayDialog({ date, takenAt, defaultTime, note, onClose, onSave }: Props) {
  const [time, setTime] = useState(defaultTime)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (date) {
      setTime(takenAt ? hhmm(takenAt) : defaultTime)
      setError(undefined)
    }
  }, [date, takenAt, defaultTime])

  const run = async (t: string | null) => {
    if (!date) return
    setBusy(true)
    try {
      await onSave(date, t)
      onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!date} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{date && formatDate(date)}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {note && <Typography variant="body2" color="text.secondary">{note}</Typography>}
          <Typography variant="body2">{takenAt ? `${hhmm(takenAt)} に記録済み` : '記録なし'}</Typography>
          <TextField
            type="time"
            label="飲んだ時刻"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {takenAt && (
          <Button color="error" onClick={() => run(null)} disabled={busy} sx={{ mr: 'auto' }}>
            記録を消す
          </Button>
        )}
        <Button color="inherit" onClick={onClose}>キャンセル</Button>
        <Button variant="contained" onClick={() => run(time)} disabled={busy || !time}>
          {takenAt ? '時刻を変更' : '記録する'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
