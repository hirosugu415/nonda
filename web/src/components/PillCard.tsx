import { Box, Button, Card, LinearProgress, Stack, Typography } from '@mui/material'
import { BREAK_ALLOWED_FROM, BREAK_DAYS, MAX_RUN_DAYS, SHEET_SIZE, type PillState } from '../../../shared/pill.ts'
import { formatDate } from '../time.ts'
import { colors } from '../theme.ts'

type Props = {
  state: PillState
  /** 本人のみ：操作ボタン */
  actions?: {
    onBreak: () => void
    onCancelBreak: () => void
    onResume: () => void
  }
}

function Stat({ label, value, unit }: { label: string; value: React.ReactNode; unit?: string }) {
  return (
    <Box sx={{ flex: 1 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography sx={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 600, lineHeight: 1.2 }}>
        {value}
        {unit && <Box component="span" sx={{ fontSize: 13, color: 'text.secondary', ml: 0.5 }}>{unit}</Box>}
      </Typography>
    </Box>
  )
}

/** ピルの状況（シート何錠目・連続日数・残りシート・休薬/お休み） */
export default function PillCard({ state, actions }: Props) {
  if (state.kind === 'unknown') return null

  if (state.kind === 'rest') {
    return (
      <Card sx={{ p: 2 }}>
        <Stack direction="row" sx={{ alignItems: 'center' }}>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>休薬中 {state.day} / {state.total}日目</Typography>
            <Typography variant="body2" color="text.secondary">{formatDate(state.resumeOn)} からシートの続きを再開</Typography>
          </Box>
          {actions && <Button size="small" color="inherit" onClick={actions.onCancelBreak}>取り消す</Button>}
        </Stack>
      </Card>
    )
  }

  if (state.kind === 'paused') {
    return (
      <Card sx={{ p: 2 }}>
        <Stack direction="row" sx={{ alignItems: 'center' }}>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ fontWeight: 700 }}>服用お休み中</Typography>
            <Typography variant="body2" color="text.secondary">{formatDate(state.since)} から・通知は止まっています</Typography>
          </Box>
          {actions && <Button size="small" variant="outlined" onClick={actions.onResume}>再開する</Button>}
        </Stack>
      </Card>
    )
  }

  const { runDay, sheetPos, remaining, canBreak, mustBreak } = state
  const message = mustBreak
    ? `連続${MAX_RUN_DAYS}日目です。${BREAK_DAYS}日間休薬してください`
    : canBreak
      ? `出血が3日続いたら${BREAK_DAYS}日間休薬できます`
      : `${BREAK_ALLOWED_FROM}日目から休薬できます（あと${BREAK_ALLOWED_FROM - runDay}日）`

  return (
    <Card sx={{ p: 2 }}>
      <Stack direction="row" spacing={1}>
        <Stat label="シート" value={sheetPos} unit={`/ ${SHEET_SIZE}錠目`} />
        <Stat label="連続服用" value={runDay} unit="日目" />
        <Stat label="未開封" value={Math.max(0, remaining)} unit="シート" />
      </Stack>

      <Box sx={{ position: 'relative', mt: 2 }}>
        <LinearProgress
          variant="determinate"
          value={Math.min(100, (runDay / MAX_RUN_DAYS) * 100)}
          sx={{ height: 6, borderRadius: 3, bgcolor: colors.rest }}
        />
        <Box
          sx={{
            position: 'absolute', top: -3, width: 2, height: 12, bgcolor: 'text.secondary', opacity: 0.4,
            left: `${(BREAK_ALLOWED_FROM / MAX_RUN_DAYS) * 100}%`,
          }}
        />
      </Box>

      <Stack direction="row" sx={{ alignItems: 'center', mt: 1.5, gap: 1 }}>
        <Typography variant="body2" sx={{ flex: 1, color: mustBreak ? colors.warn : 'text.secondary', fontWeight: mustBreak ? 700 : 400 }}>
          {message}
        </Typography>
        {actions && (
          <Button size="small" variant={mustBreak ? 'contained' : 'outlined'} onClick={actions.onBreak}>
            休薬する
          </Button>
        )}
      </Stack>

      {remaining <= 1 && (
        <Typography variant="body2" sx={{ mt: 1, color: colors.warn }}>
          {remaining <= 0 ? '今のシートが最後です。' : '未開封のシートが残り1枚です。'}次の処方を忘れずに。
        </Typography>
      )}
    </Card>
  )
}
