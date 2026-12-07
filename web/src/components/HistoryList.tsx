import { Card, CardContent, Stack, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import type { DayRecord } from '../api.ts'
import { formatDate, formatTime } from '../time.ts'

export default function HistoryList({ history }: { history: DayRecord[] }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 700 }}>最近の記録</Typography>
        <Stack spacing={1}>
          {history.map((d) => (
            <Stack key={d.date} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {d.taken ? <CheckCircleIcon color="success" /> : <CancelIcon color="disabled" />}
              <Typography sx={{ width: 80 }}>{formatDate(d.date)}</Typography>
              <Typography color="text.secondary">{d.taken ? `${formatTime(d.takenAt)} に記録` : '記録なし'}</Typography>
            </Stack>
          ))}
        </Stack>
      </CardContent>
    </Card>
  )
}
