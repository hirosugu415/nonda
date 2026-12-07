import { useEffect, useState } from 'react'
import { Alert, Button, Collapse, Stack, TextField, Typography } from '@mui/material'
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
  const [stock, setStock] = useState('2')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [advanced, setAdvanced] = useState(false)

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

  const stockNum = () => {
    const s = Number(stock)
    if (!(Number.isInteger(s) && s >= 0 && s <= 99)) throw new Error('未開封のシート数を入力してください')
    return s
  }

  /** 今日を1錠目・連続1日目として始める */
  const startToday = () => run(async () => {
    const s = stockNum()
    if (pill && !confirm('今日を1錠目として始め直しますか？')) return
    await onSave(makeConfig(today, 1, 1, s))
    setAdvanced(false)
  })

  /** 途中から：錠数・日数を手入力 */
  const saveManual = () => run(async () => {
    const p = Number(sheetPos), r = Number(runDay), s = stockNum()
    if (!(p >= 1 && p <= SHEET_SIZE)) throw new Error(`シートの錠数は1〜${SHEET_SIZE}で入力してください`)
    if (!(r >= 1 && r <= 365)) throw new Error('連続服用の日数を入力してください')
    await onSave(makeConfig(today, p, r, s))
    setAdvanced(false)
  })

  const numField = (label: string, value: string, set: (v: string) => void, helper?: string) => (
    <TextField
      size="small" type="number" label={label} value={value} helperText={helper}
      onChange={(e) => set(e.target.value)}
      slotProps={{ htmlInput: { inputMode: 'numeric', min: 0 } }}
    />
  )

  if (st && st.kind !== 'active' && st.kind !== 'unknown') {
    return (
      <Typography variant="body2" color="text.secondary">
        {st.kind === 'rest' ? '休薬中' : '服用お休み中'}は、ホーム画面のカードから再開・取り消しができます。
      </Typography>
    )
  }

  const manualForm = (
    <Stack spacing={2} sx={{ pt: 1 }}>
      <Typography variant="body2" color="text.secondary">
        {todayTaken ? '今日飲んだ錠剤' : '今日飲む錠剤'}について入力してください。
      </Typography>
      {numField('今のシートの何錠目？', sheetPos, setSheetPos, `1〜${SHEET_SIZE}`)}
      {numField('連続服用の何日目？', runDay, setRunDay, '飲み始め（休薬明け）から数えて')}
      {pill && numField('未開封のシート数', stock, setStock, '今使っているシートは除く')}
      <Button variant="outlined" onClick={saveManual} disabled={busy} sx={{ alignSelf: 'flex-start' }}>
        この内容で保存
      </Button>
    </Stack>
  )

  // まだ設定していない
  if (!pill) {
    return (
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          1錠目を飲む日に押してください。シートの錠数・連続日数を自動で数え、休薬中は通知を止めます。
        </Typography>
        {numField('未開封のシート数', stock, setStock, '今日から使うシートは除く（3シートもらったなら 2）')}
        <Button variant="contained" onClick={startToday} disabled={busy} sx={{ alignSelf: 'flex-start' }}>
          今日から飲み始める
        </Button>
        {error && <Alert severity="error">{error}</Alert>}
        <Button size="small" color="inherit" onClick={() => setAdvanced((v) => !v)} sx={{ alignSelf: 'flex-start', color: 'text.secondary' }}>
          すでに飲んでいる途中から設定する
        </Button>
        <Collapse in={advanced}>{manualForm}</Collapse>
      </Stack>
    )
  }

  // 設定済み（服用中）
  return (
    <Stack spacing={1.5}>
      <Typography variant="body2" color="text.secondary">
        錠数や日数がずれたときは「錠数・日数を直す」から修正できます。
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button size="small" variant="outlined" onClick={() => setAdvanced((v) => !v)}>錠数・日数を直す</Button>
        <Button size="small" variant="outlined" onClick={startToday} disabled={busy}>今日から1錠目で始め直す</Button>
      </Stack>
      <Collapse in={advanced}>{manualForm}</Collapse>
      <Stack direction="row" sx={{ gap: 1, pt: 1 }}>
        <Button
          size="small"
          color="inherit"
          disabled={busy}
          sx={{ color: 'text.secondary' }}
          onClick={() => confirm('服用をお休みしますか？（お休み中は通知が止まります）') && run(onPause)}
        >
          服用をお休みする
        </Button>
        <Button
          size="small"
          color="inherit"
          disabled={busy}
          sx={{ color: 'text.secondary' }}
          onClick={() => confirm('ピル管理をオフにしますか？') && run(() => onSave(null))}
        >
          ピル管理をオフにする
        </Button>
      </Stack>
    </Stack>
  )
}
