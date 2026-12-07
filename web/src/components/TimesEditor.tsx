import { Button, IconButton, MenuItem, Select, Stack, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import { HOURS, MINUTES } from '../time.ts'

/** 通知時刻の編集（1・2回目は必須、3回目は任意） */
export default function TimesEditor({ times, onChange }: { times: string[]; onChange: (t: string[]) => void }) {
  const set = (i: number, part: 'h' | 'm', v: string) => {
    const [h, m] = times[i].split(':')
    const next = [...times]
    next[i] = part === 'h' ? `${v}:${m}` : `${h}:${v}`
    onChange(next)
  }
  return (
    <Stack spacing={1.5}>
      {times.map((t, i) => {
        const [h, m] = t.split(':')
        return (
          <Stack key={i} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography sx={{ fontWeight: 700, width: 64 }}>{i + 1}回目</Typography>
            <Select size="small" value={h} onChange={(e) => set(i, 'h', e.target.value)}>
              {HOURS.map((x) => <MenuItem key={x} value={x}>{x}時</MenuItem>)}
            </Select>
            <Select size="small" value={m} onChange={(e) => set(i, 'm', e.target.value)}>
              {MINUTES.map((x) => <MenuItem key={x} value={x}>{x}分</MenuItem>)}
            </Select>
            {i === 2 && (
              <IconButton aria-label="3回目を削除" onClick={() => onChange(times.slice(0, 2))}>
                <DeleteIcon />
              </IconButton>
            )}
          </Stack>
        )
      })}
      {times.length < 3 && (
        <Button startIcon={<AddIcon />} onClick={() => onChange([...times, '22:00'])} sx={{ alignSelf: 'flex-start' }}>
          3回目を追加（任意）
        </Button>
      )}
    </Stack>
  )
}

/** 時刻が重複せず昇順に並べられるか確認し、並べ替えた配列を返す */
export function normalizeTimes(times: string[]): { ok: true; times: string[] } | { ok: false; error: string } {
  const sorted = [...times].sort()
  if (new Set(sorted).size !== sorted.length) return { ok: false, error: '同じ時刻が重複しています' }
  return { ok: true, times: sorted }
}
