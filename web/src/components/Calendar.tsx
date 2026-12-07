import { useRef } from 'react'
import { Box, IconButton, LinearProgress, Stack, Typography } from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { alpha, useTheme } from '@mui/material/styles'
import { hhmm, shiftMonth, todayJST } from '../time.ts'

const WEEK = ['日', '月', '火', '水', '木', '金', '土']

type Props = {
  month: string // YYYY-MM
  records?: Record<string, string> // date -> takenAt
  loading?: boolean
  onMonthChange: (m: string) => void
  /** 日付タップ（今日以前のみ呼ばれる）。未指定ならタップ不可 */
  onDayClick?: (date: string) => void
  /** 記録のない日に表示するラベル（休薬・お休みなど） */
  mark?: (date: string) => string | null
}

/** TimeTree 風の月カレンダー。飲んだ日は薄く色付け＋時刻を表示 */
export default function Calendar({ month, records, loading, onMonthChange, onDayClick, mark }: Props) {
  const theme = useTheme()
  const today = todayJST()
  const [y, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(y, m - 1, 1))
  const start = new Date(first.getTime() - first.getUTCDay() * 86_400_000)
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const weeks = Math.ceil((first.getUTCDay() + daysInMonth) / 7)
  const cells = Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86_400_000)
    return { date: d.toISOString().slice(0, 10), day: d.getUTCDate(), dow: d.getUTCDay(), inMonth: d.getUTCMonth() === m - 1 }
  })
  const takenCount = records ? Object.keys(records).length : 0

  // 左右スワイプで月移動
  const touchX = useRef<number | null>(null)

  return (
    <Box
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        if (Math.abs(dx) > 60) onMonthChange(shiftMonth(month, dx < 0 ? 1 : -1))
        touchX.current = null
      }}
    >
      <Stack direction="row" sx={{ alignItems: 'center', px: 1, pb: 1.5 }}>
        <Typography sx={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 22 }}>
          {y}.{String(m).padStart(2, '0')}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ ml: 1.5 }}>
          {takenCount}日 記録
        </Typography>
        <Box sx={{ flex: 1 }} />
        <IconButton size="small" aria-label="前の月" onClick={() => onMonthChange(shiftMonth(month, -1))}>
          <ChevronLeftIcon />
        </IconButton>
        <IconButton
          size="small"
          aria-label="今月"
          onClick={() => onMonthChange(today.slice(0, 7))}
          sx={{ fontSize: 12, fontWeight: 700, borderRadius: 2, px: 1 }}
        >
          今日
        </IconButton>
        <IconButton size="small" aria-label="次の月" onClick={() => onMonthChange(shiftMonth(month, 1))}>
          <ChevronRightIcon />
        </IconButton>
      </Stack>

      <Box sx={{ height: 2 }}>{loading && <LinearProgress sx={{ height: 2, borderRadius: 1 }} />}</Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {WEEK.map((w, i) => (
          <Typography
            key={w}
            sx={{
              textAlign: 'center',
              fontSize: 11,
              fontWeight: 700,
              py: 0.75,
              color: i === 0 ? '#e11d48' : i === 6 ? '#2563eb' : 'text.secondary',
            }}
          >
            {w}
          </Typography>
        ))}
        {cells.map((c) => {
          const takenAt = records?.[c.date]
          const isToday = c.date === today
          const isFuture = c.date > today
          const label = !takenAt && mark ? mark(c.date) : null
          return (
            <Box
              key={c.date}
              onClick={onDayClick && c.inMonth && !isFuture ? () => onDayClick(c.date) : undefined}
              sx={{
                cursor: onDayClick && c.inMonth && !isFuture ? 'pointer' : 'default',
                '&:active': onDayClick && c.inMonth && !isFuture ? { bgcolor: alpha(theme.palette.primary.main, 0.18) } : undefined,
                minHeight: 62,
                borderTop: `1px solid ${theme.palette.divider}`,
                px: 0.5,
                pt: 0.5,
                opacity: c.inMonth ? 1 : 0.35,
                bgcolor: takenAt ? alpha(theme.palette.primary.main, 0.1) : label ? 'rgba(28,36,35,0.05)' : 'transparent',
                transition: 'background-color .3s',
              }}
            >
              <Box
                sx={{
                  width: 22,
                  height: 22,
                  mx: 'auto',
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'Outfit, sans-serif',
                  fontSize: 12,
                  fontWeight: isToday ? 700 : 500,
                  bgcolor: isToday ? 'text.primary' : 'transparent',
                  color: isToday
                    ? 'background.paper'
                    : c.dow === 0
                      ? '#e11d48'
                      : c.dow === 6
                        ? '#2563eb'
                        : isFuture
                          ? 'text.disabled'
                          : 'text.primary',
                }}
              >
                {c.day}
              </Box>
              {label && (
                <Typography sx={{ mt: 0.5, textAlign: 'center', fontSize: 10, color: 'text.secondary' }}>{label}</Typography>
              )}
              {takenAt && (
                <Box
                  sx={{
                    mt: 0.5,
                    mx: 'auto',
                    width: 'fit-content',
                    px: 0.6,
                    borderRadius: 1,
                    bgcolor: alpha(theme.palette.primary.main, 0.85),
                    color: '#fff',
                    fontFamily: 'Outfit, sans-serif',
                    fontSize: 10.5,
                    fontWeight: 600,
                    lineHeight: '16px',
                    letterSpacing: 0.2,
                  }}
                >
                  {hhmm(takenAt)}
                </Box>
              )}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}
