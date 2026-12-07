import { Box, ButtonBase, Skeleton, Stack, Typography } from '@mui/material'
import { keyframes } from '@mui/material/styles'
import MedicationRoundedIcon from '@mui/icons-material/MedicationRounded'
import CheckRoundedIcon from '@mui/icons-material/CheckRounded'
import HourglassTopRoundedIcon from '@mui/icons-material/HourglassTopRounded'
import { brand } from '../theme.ts'
import { hhmm } from '../time.ts'

const SIZE = 236
const pulse = keyframes`
  0% { transform: scale(1); opacity: .45 }
  100% { transform: scale(1.38); opacity: 0 }
`
const pop = keyframes`
  0% { transform: scale(.82); opacity: 0 }
  60% { transform: scale(1.04); opacity: 1 }
  100% { transform: scale(1) }
`
const float = keyframes`
  0%, 100% { transform: translateY(0) }
  50% { transform: translateY(-4px) }
`

const circle = { width: SIZE, height: SIZE, borderRadius: '50%' } as const
const timeText = { fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 52, lineHeight: 1, letterSpacing: '-0.02em' }

export function HeroSkeleton() {
  return (
    <Stack sx={{ alignItems: 'center', py: 3 }}>
      <Skeleton variant="circular" width={SIZE} height={SIZE} />
    </Stack>
  )
}

/** 本人：飲んだボタン */
export function TakeButton({ onTake }: { onTake: () => void }) {
  return (
    <Stack sx={{ alignItems: 'center', py: 3 }}>
      <Box sx={{ position: 'relative', ...circle }}>
        {[0, 1.2].map((delay) => (
          <Box
            key={delay}
            sx={{
              position: 'absolute', inset: 0, borderRadius: '50%', background: brand.gradient,
              animation: `${pulse} 2.4s ${delay}s ease-out infinite`,
            }}
          />
        ))}
        <ButtonBase
          onClick={() => {
            navigator.vibrate?.(20)
            onTake()
          }}
          sx={{
            position: 'relative', ...circle, background: brand.gradient, color: '#fff',
            flexDirection: 'column', gap: 0.5,
            boxShadow: '0 28px 50px -18px rgba(13,148,136,.7), inset 0 2px 0 rgba(255,255,255,.35), inset 0 -8px 24px rgba(0,0,0,.12)',
            transition: 'transform .15s ease',
            '&:active': { transform: 'scale(.95)' },
          }}
        >
          <MedicationRoundedIcon sx={{ fontSize: 44, opacity: 0.95, animation: `${float} 3s ease-in-out infinite` }} />
          <Typography sx={{ fontSize: 38, fontWeight: 900, letterSpacing: '0.06em' }}>飲んだ</Typography>
        </ButtonBase>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
        タップして今日の記録を完了
      </Typography>
    </Stack>
  )
}

/** 飲んだ状態（本人・家族共通） */
export function TakenCircle({ takenAt, footer }: { takenAt?: string; footer?: React.ReactNode }) {
  return (
    <Stack sx={{ alignItems: 'center', py: 3 }}>
      <Stack
        sx={{
          ...circle, alignItems: 'center', justifyContent: 'center', gap: 1,
          bgcolor: '#fff',
          border: '1px solid rgba(13,148,136,.18)',
          boxShadow: '0 24px 50px -24px rgba(13,148,136,.45), inset 0 0 0 10px #ecfdf8',
          animation: `${pop} .45s cubic-bezier(.2,.9,.3,1.2)`,
        }}
      >
        <Box sx={{ width: 44, height: 44, borderRadius: '50%', background: brand.gradient, display: 'grid', placeItems: 'center', color: '#fff' }}>
          <CheckRoundedIcon />
        </Box>
        <Typography sx={timeText}>{hhmm(takenAt)}</Typography>
        <Typography variant="body2" sx={{ color: 'primary.dark', fontWeight: 700 }}>に飲みました</Typography>
      </Stack>
      <Box sx={{ mt: 2, minHeight: 32 }}>{footer}</Box>
    </Stack>
  )
}

/** 家族：まだ飲んでいない */
export function NotYetCircle() {
  return (
    <Stack sx={{ alignItems: 'center', py: 3 }}>
      <Stack
        sx={{
          ...circle, alignItems: 'center', justifyContent: 'center', gap: 1,
          bgcolor: '#fff',
          border: '1px solid rgba(245,158,11,.25)',
          boxShadow: '0 24px 50px -24px rgba(245,158,11,.5), inset 0 0 0 10px #fffbeb',
        }}
      >
        <HourglassTopRoundedIcon sx={{ fontSize: 40, color: '#f59e0b' }} />
        <Typography sx={{ fontSize: 34, fontWeight: 900 }}>まだ</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 700 }}>今日の記録はありません</Typography>
      </Stack>
      <Box sx={{ mt: 2, minHeight: 32 }} />
    </Stack>
  )
}
