import { useEffect, useState } from 'react'
import {
  Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, Snackbar,
  Stack, TextField, Typography,
} from '@mui/material'
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded'
import { api } from '../api.ts'
import { useStatus } from '../useStatus.ts'
import { useMonthRecords } from '../useMonthRecords.ts'
import { unsubscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'
import Header from '../components/Header.tsx'
import Calendar from '../components/Calendar.tsx'
import Section from '../components/Section.tsx'
import NotificationSetting from '../components/NotificationSetting.tsx'
import TimesEditor, { normalizeTimes } from '../components/TimesEditor.tsx'
import { HeroSkeleton, TakeButton, TakenCircle } from '../components/Hero.tsx'
import DayDialog from '../components/DayDialog.tsx'
import PillCard from '../components/PillCard.tsx'
import PillSettings from '../components/PillSettings.tsx'
import { PausedCircle, RestCircle } from '../components/Hero.tsx'
import { addDays, cancelBreak, pause, pillState, resume, startBreak, BREAK_ALLOWED_FROM, BREAK_DAYS, type PillConfig } from '../../../shared/pill.ts'
import { formatDate, todayJST } from '../time.ts'

type Props = { state: Extract<LocalState, { mode: 'patient' }>; onChange: (s: LocalState | null) => void }

export default function PatientHome({ state, onChange }: Props) {
  const { data, setData, error, reload } = useStatus({ userId: state.userId })
  const cal = useMonthRecords({ userId: state.userId })
  const [toast, setToast] = useState<string>()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [dayOpen, setDayOpen] = useState<string | null>(null)

  const today = data?.today.date ?? todayJST()
  const pill = data?.pill ?? null
  const pst = pillState(pill, today)
  // 今日すでに飲んでいれば、休薬・お休みは明日から
  const fromDay = data?.today.taken ? addDays(today, 1) : today

  // ピル設定の更新（楽観的：画面はすぐ変え、通信は裏で。失敗したら元に戻す）
  const updatePill = async (next: PillConfig | null, msg?: string) => {
    if (!data) return
    const before = data
    setData({ ...data, pill: next })
    if (msg) setToast(msg)
    api.setPill(state.userId, next).catch((e) => {
      setData(before)
      setToast(`保存できませんでした：${(e as Error).message}`)
    })
  }

  const pillActions = pill && {
    onBreak: () => {
      if (pst?.kind !== 'active') return
      const q = pst.canBreak
        ? `${formatDate(fromDay)}から${BREAK_DAYS}日間休薬しますか？`
        : `まだ連続${pst.runDay}日目です（通常は${BREAK_ALLOWED_FROM}日目から）。${formatDate(fromDay)}から${BREAK_DAYS}日間休薬しますか？`
      if (confirm(q)) updatePill(startBreak(pill, fromDay), '休薬を設定しました').catch(() => {})
    },
    onCancelBreak: () => {
      if (confirm('休薬を取り消しますか？')) updatePill(cancelBreak(pill), '休薬を取り消しました').catch(() => {})
    },
    onResume: () => {
      if (confirm('今日から服用を再開しますか？（シートの続きから）')) updatePill(resume(pill, today), '再開しました').catch(() => {})
    },
  }

  const calendarMark = (date: string) => {
    if (date > today) return null
    const s = pillState(pill, date)
    return s?.kind === 'rest' ? '休薬' : s?.kind === 'paused' ? 'お休み' : null
  }

  // カレンダーから任意の日の記録を設定
  // （楽観的：ダイアログはすぐ閉じ、通信は裏で。失敗したら元に戻す）
  const saveDay = async (date: string, time: string | null) => {
    const prev = cal.records?.[date] ?? null
    const takenAt = time ? new Date(`${date}T${time}:00+09:00`).toISOString() : null
    const isToday = !!data && date === data.today.date
    const applyToday = (t: string | null) =>
      setData((d) => (d ? { ...d, today: { ...d.today, taken: !!t, takenAt: t ?? undefined } } : d))
    cal.patch(date, takenAt)
    if (isToday) applyToday(takenAt)
    setToast(takenAt ? '記録しました' : '記録を消しました')
    api.record(state.userId, date, time).catch((e) => {
      cal.patch(date, prev)
      if (isToday) applyToday(prev)
      setToast(`保存できませんでした：${(e as Error).message}`)
    })
  }

  // 通知から開かれた場合はクエリを消しておく
  useEffect(() => {
    const url = new URL(location.href)
    if (url.searchParams.has('from')) {
      url.searchParams.delete('from')
      history.replaceState(null, '', url.toString())
    }
  }, [])

  // 楽観的更新：押した瞬間に画面を「飲んだ」にし、通信は裏で行う（失敗したら元に戻す）
  const take = async () => {
    if (!data) return
    const before = data
    const takenAt = new Date().toISOString()
    setData({ ...data, today: { ...data.today, taken: true, takenAt } })
    cal.patch(data.today.date, takenAt)
    try {
      await api.take(state.userId)
    } catch (e) {
      setData(before)
      cal.patch(before.today.date, null)
      setToast(`記録できませんでした：${(e as Error).message}`)
    }
  }

  const untake = async () => {
    if (!data || !confirm('今日の記録を取り消しますか？')) return
    const before = data
    setData({ ...data, today: { ...data.today, taken: false, takenAt: undefined } })
    cal.patch(data.today.date, null)
    api.untake(state.userId).catch((e) => {
      setData(before)
      cal.patch(before.today.date, before.today.takenAt ?? null)
      setToast(`取り消せませんでした：${(e as Error).message}`)
    })
  }

  return (
    <Stack spacing={2}>
      <Header title={`${state.name} さん`} onSettings={() => setSettingsOpen(true)} />

      {error && <Alert severity="error" action={<Button onClick={reload}>再読込</Button>}>{error}</Alert>}

      {!data ? (
        <HeroSkeleton />
      ) : pst?.kind === 'rest' && !data.today.taken ? (
        <RestCircle day={pst.day} total={pst.total} caption={<Typography variant="body2" color="text.secondary">今日は飲まない日です</Typography>} />
      ) : pst?.kind === 'paused' && !data.today.taken ? (
        <PausedCircle />
      ) : data.today.taken ? (
        <TakenCircle
          takenAt={data.today.takenAt}
          caption={
            <Button size="small" color="inherit" onClick={untake} sx={{ color: 'text.secondary' }}>
              記録を取り消す
            </Button>
          }
        />
      ) : (
        <TakeButton onTake={take} />
      )}

      {pst && pillActions && <PillCard state={pst} actions={pillActions} />}

      <Card sx={{ p: 1.5 }}>
        <Calendar
          mark={calendarMark}
          month={cal.month}
          records={cal.records}
          loading={cal.loading}
          onMonthChange={cal.setMonth}
          onDayClick={setDayOpen}
        />
      </Card>

      <DayDialog
        date={dayOpen}
        takenAt={dayOpen ? cal.records?.[dayOpen] : undefined}
        defaultTime={data?.times[0] ?? '09:00'}
        note={dayOpen ? calendarMark(dayOpen) === '休薬' ? '休薬日です' : undefined : undefined}
        onClose={() => setDayOpen(null)}
        onSave={saveDay}
      />

      {data && (
        <SettingsDialog
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          userId={state.userId}
          shareCode={data.shareCode}
          initialName={data.name}
          initialTimes={data.times}
          onCopied={() => setToast('コピーしました')}
          pillSlot={
            <PillSettings
              pill={pill}
              todayTaken={data.today.taken}
              onSave={(p) => updatePill(p, '保存しました')}
              onPause={() => (pill ? updatePill(pause(pill, fromDay), '服用お休みにしました') : Promise.resolve())}
            />
          }
          onSave={async (name, times) => {
            // 楽観的：すぐ反映して閉じ、通信は裏で。失敗したら元に戻す
            const before = data
            setData({ ...data, name, times })
            onChange({ ...state, name })
            setToast('保存しました')
            api.update(state.userId, name, times).catch((e) => {
              setData(before)
              onChange({ ...state, name: before.name })
              setToast(`保存できませんでした：${(e as Error).message}`)
            })
          }}
          onReset={async () => {
            const endpoint = await unsubscribePush().catch(() => null)
            if (endpoint) await api.unsubscribe(endpoint).catch(() => {})
            onChange(null)
          }}
        />
      )}

      <Snackbar open={!!toast} autoHideDuration={2500} onClose={() => setToast(undefined)} message={toast} />
    </Stack>
  )
}

function SettingsDialog(props: {
  open: boolean
  onClose: () => void
  userId: string
  shareCode?: string
  initialName: string
  initialTimes: string[]
  onCopied: () => void
  pillSlot: React.ReactNode
  onSave: (name: string, times: string[]) => Promise<void>
  onReset: () => Promise<void>
}) {
  const [name, setName] = useState(props.initialName)
  const [times, setTimes] = useState(props.initialTimes)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (props.open) {
      setName(props.initialName); setTimes(props.initialTimes); setError(undefined)
    }
  }, [props.open, props.initialName, props.initialTimes])

  const save = async () => {
    const n = normalizeTimes(times)
    if (!n.ok) return setError(n.error)
    setBusy(true)
    try {
      await props.onSave(name.trim() || 'わたし', n.times)
      props.onClose()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={props.open} onClose={props.onClose} fullWidth scroll="body">
      <DialogTitle sx={{ fontWeight: 900 }}>設定</DialogTitle>
      <DialogContent>
        <Stack spacing={3} divider={<Divider flexItem />}>
          <Section title="お名前">
            <TextField fullWidth size="small" value={name} onChange={(e) => setName(e.target.value)} />
          </Section>
          <Section title="通知する時刻">
            <TimesEditor times={times} onChange={setTimes} />
          </Section>
          <Section title="ピル（フレックス）">{props.pillSlot}</Section>
          <Section title="通知">
            <NotificationSetting who={{ role: 'patient', userId: props.userId }} />
          </Section>
          {props.shareCode && (
            <Section title="家族・彼氏との共有コード">
              <Stack direction="row" sx={{ alignItems: 'center' }}>
                <Typography sx={{ fontFamily: 'Outfit, monospace', fontWeight: 700, fontSize: 30, letterSpacing: '0.2em', flex: 1 }}>
                  {props.shareCode}
                </Typography>
                <IconButton
                  aria-label="コピー"
                  onClick={() => navigator.clipboard?.writeText(props.shareCode!).then(props.onCopied)}
                >
                  <ContentCopyRoundedIcon />
                </IconButton>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                相手のアプリで「家族・彼氏モード」を選び、このコードを入力してもらってください。
              </Typography>
            </Section>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <Box>
            <Button
              color="error"
              size="small"
              onClick={() => {
                if (confirm('この端末の設定を初期化して最初の画面に戻りますか？（スプレッドシートの記録は残ります）')) props.onReset()
              }}
            >
              この端末の設定を初期化
            </Button>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={props.onClose} color="inherit">閉じる</Button>
        <Button variant="contained" onClick={save} disabled={busy}>保存</Button>
      </DialogActions>
    </Dialog>
  )
}
