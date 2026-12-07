import { Box, ButtonBase, Skeleton, Stack, Typography } from '@mui/material'
import CheckIcon from '@mui/icons-material/Check'
import { colors } from '../theme.ts'
import { hhmm } from '../time.ts'

const SIZE = 210
const circle = { width: SIZE, height: SIZE, borderRadius: '50%' } as const
const timeText = { fontFamily: 'Outfit, sans-serif', fontWeight: 600, fontSize: 44, lineHeight: 1 }

function Wrap({ children, caption }: { children: React.ReactNode; caption?: React.ReactNode }) {
  return (
    <Stack sx={{ alignItems: 'center', py: 3 }}>
      {children}
      <Box sx={{ mt: 2, minHeight: 32, display: 'flex', alignItems: 'center' }}>{caption}</Box>
    </Stack>
  )
}

export function HeroSkeleton() {
  return <Wrap><Skeleton variant="circular" width={SIZE} height={SIZE} /></Wrap>
}

/** 本人：飲んだボタン */
export function TakeButton({ onTake, caption }: { onTake: () => void; caption?: React.ReactNode }) {
  return (
    <Wrap caption={caption}>
      <ButtonBase
        onClick={() => {
          navigator.vibrate?.(15)
          onTake()
        }}
        sx={{
          ...circle,
          bgcolor: colors.accent,
          color: '#fff',
          boxShadow: '0 6px 16px -8px rgba(0,0,0,.35)',
          transition: 'transform .12s ease, background-color .12s',
          '&:active': { transform: 'scale(.97)', bgcolor: '#0b5f58' },
        }}
      >
        <Typography sx={{ fontSize: 34, fontWeight: 700, letterSpacing: '0.04em' }}>飲んだ</Typography>
      </ButtonBase>
    </Wrap>
  )
}

/** 飲んだ状態（本人・家族共通） */
export function TakenCircle({ takenAt, caption }: { takenAt?: string; caption?: React.ReactNode }) {
  return (
    <Wrap caption={caption}>
      <Stack sx={{ ...circle, alignItems: 'center', justifyContent: 'center', gap: 1, bgcolor: '#fff', border: `2px solid ${colors.accent}` }}>
        <CheckIcon sx={{ color: colors.accent, fontSize: 32 }} />
        <Typography sx={timeText}>{hhmm(takenAt)}</Typography>
        <Typography variant="body2" color="text.secondary">に飲みました</Typography>
      </Stack>
    </Wrap>
  )
}

/** 家族：まだ記録がない */
export function NotYetCircle({ caption }: { caption?: React.ReactNode }) {
  return (
    <Wrap caption={caption}>
      <Stack sx={{ ...circle, alignItems: 'center', justifyContent: 'center', gap: 0.5, bgcolor: '#fff', border: '2px dashed rgba(28,36,35,.2)' }}>
        <Typography sx={{ fontSize: 30, fontWeight: 700 }}>まだ</Typography>
        <Typography variant="body2" color="text.secondary">今日の記録はありません</Typography>
      </Stack>
    </Wrap>
  )
}

/** 休薬期間 */
export function RestCircle({ day, total, caption }: { day: number; total: number; caption?: React.ReactNode }) {
  return (
    <Wrap caption={caption}>
      <Stack sx={{ ...circle, alignItems: 'center', justifyContent: 'center', gap: 0.5, bgcolor: colors.rest }}>
        <Typography variant="body2" color="text.secondary">休薬期間</Typography>
        <Typography sx={timeText}>
          {day}<Box component="span" sx={{ fontSize: 20, color: 'text.secondary' }}> / {total}日</Box>
        </Typography>
      </Stack>
    </Wrap>
  )
}

/** 服用お休み中 */
export function PausedCircle({ caption }: { caption?: React.ReactNode }) {
  return (
    <Wrap caption={caption}>
      <Stack sx={{ ...circle, alignItems: 'center', justifyContent: 'center', gap: 0.5, bgcolor: colors.rest }}>
        <Typography sx={{ fontSize: 26, fontWeight: 700 }}>お休み中</Typography>
        <Typography variant="body2" color="text.secondary">通知は止まっています</Typography>
      </Stack>
    </Wrap>
  )
}
