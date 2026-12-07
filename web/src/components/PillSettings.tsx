import { useEffect, useState } from 'react'
import { Alert, Button, Stack, TextField, Typography } from '@mui/material'
import { SHEET_SIZE, makeConfig, pillState, type PillConfig } from '../../../shared/pill.ts'
import { todayJST } from '../time.ts'

type Props = {
  pill: PillConfig | null | undefined
  todayTaken: boolean
  onSave: (pill: PillConfig | null) => Promise<void>
  onPause: () => Promise<void>
}

/** 設定画面：ピル（フレックス）管理 */
export default function PillSettings({ pill, todayTaken, onSave, onPause }: Props) {
  const today = todayJST()
  const st = pillState(pill, today)
  const [sheetPos, setSheetPos] = useState('1')
  const [runDay, setRunDay] = useState('1')
  const [stock, setStock] = useState('0')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (st?.kind === 'active') {
      setSheetPos(String(st.sheetPos)); setRunDay(String(st.runDay)); setStock(String(Math.max(0, st.remaining)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pill])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(undefined)
    try { await fn() } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }

  const save = () => run(async () => {
    const p = Number(sheetPos), r = Number(runDay), s = Number(stock)
    if (!(p >= 1 && p <= SHEET_SIZE)) throw new Error(`シートの錠数は1〜${SHEET_SIZE}で入力してください`)
    if (!(r >= 1 && r <= 365)) throw new Error('連続服用日数が不正です')
    if (!(s >= 0 && s <= 99)) throw new Error('未開封シート数が不正です')
    await onSave(makeConfig(today, p, r, s))
    setEditing(false)
  })

  const numField = (label: string, value: string, set: (v: string) => void, helper?: string) => (
    <TextField
      size="small" type="number" label={label} value={value} helperText={helper}
      onChange={(e) => set(e.target.value)}
      slotProps={{ htmlInput: { inputMode: 'numeric', min: 0 } }}
    />
  )

  if (!pill && !editing) {
    return (
      <Stack spacing={1}>
        <Typography variant="body2" color="text.secondary">
          シートの何錠目か・連続服用日数・残りシート数を管理し、休薬中は通知を止めます。
        </Typography>
        <Button variant="outlined" onClick={() => setEditing(true)} sx={{ alignSelf: 'flex-start' }}>設定する</Button>
      </Stack>
    )
  }

  if (st && st.kind !== 'active' && !editing) {
    return (
      <Typography variant="body2" color="text.secondary">
        {st.kind === 'rest' ? '休薬中' : '服用お休み中'}は、ホーム画面のカードから再開・取り消しができます。
      </Typography>
    )
  }

  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {todayTaken ? '今日飲んだ錠剤' : '今日飲む錠剤'}について入力してください。
      </Typography>
      {numField('今のシートの何錠目？', sheetPos, setSheetPos, `1〜${SHEET_SIZE}`)}
      {numField('連続服用の何日目？', runDay, setRunDay, '前回の休薬明けから数えて')}
      {numField('未開封のシート数', stock, setStock, '今使っているシートは除く')}
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" spacing={1}>
        <Button variant="contained" onClick={save} disabled={busy}>保存</Button>
        {pill && (
          <Button color="inherit" disabled={busy} onClick={() => confirm('ピル管理をオフにしますか？') && run(() => onSave(null))}>
            オフにする
          </Button>
        )}
      </Stack>
      {pill && (
        <Button
          color="inherit"
          disabled={busy}
          sx={{ alignSelf: 'flex-start', color: 'text.secondary' }}
          onClick={() => confirm('服用をお休みしますか？（お休み中は通知が止まります）') && run(onPause)}
        >
          服用をお休みする
        </Button>
      )}
    </Stack>
  )
}
