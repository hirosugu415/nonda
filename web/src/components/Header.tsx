import { Box, IconButton, Stack, Typography } from '@mui/material'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { todayJST } from '../time.ts'

export default function Header({ title, onSettings }: { title: string; onSettings: () => void }) {
  const t = todayJST()
  const [, m, d] = t.split('-')
  const w = '日月火水木金土'[new Date(t + 'T00:00:00Z').getUTCDay()]
  return (
    <Stack direction="row" sx={{ alignItems: 'flex-end', pt: 1 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontFamily: 'Outfit, sans-serif', fontWeight: 600, fontSize: 13, letterSpacing: '0.14em', color: 'primary.main' }}>
          {m}.{d} · {w}曜日
        </Typography>
        <Typography variant="h5" noWrap sx={{ mt: 0.25 }}>{title}</Typography>
      </Box>
      <IconButton
        aria-label="設定"
        onClick={onSettings}
        sx={{
          bgcolor: 'rgba(255,255,255,.75)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(11,31,29,0.06)',
          boxShadow: '0 6px 20px -10px rgba(11,31,29,.25)',
          '&:hover': { bgcolor: '#fff' },
        }}
      >
        <TuneRoundedIcon />
      </IconButton>
    </Stack>
  )
}
