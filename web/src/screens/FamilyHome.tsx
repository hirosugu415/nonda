import { useState } from 'react'
import { Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack } from '@mui/material'
import { api } from '../api.ts'
import { useStatus } from '../useStatus.ts'
import { useMonthRecords } from '../useMonthRecords.ts'
import { unsubscribePush } from '../push.ts'
import type { LocalState } from '../storage.ts'
import Header from '../components/Header.tsx'
import Calendar from '../components/Calendar.tsx'
import Section from '../components/Section.tsx'
import NotificationSetting from '../components/NotificationSetting.tsx'
import { HeroSkeleton, NotYetCircle, PausedCircle, RestCircle, TakenCircle } from '../components/Hero.tsx'
import PillCard from '../components/PillCard.tsx'
import { pillState } from '../../../shared/pill.ts'
import { todayJST } from '../time.ts'

type Props = { state: Extract<LocalState, { mode: 'family' }>; onChange: (s: LocalState | null) => void }

export default function FamilyHome({ state, onChange }: Props) {
  const { data, error, reload } = useStatus({ shareCode: state.shareCode })
  const cal = useMonthRecords({ shareCode: state.shareCode })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const name = data?.name ?? state.patientName
  const today = data?.today.date ?? todayJST()
  const pst = pillState(data?.pill, today)
  const calendarMark = (date: string) => {
    if (date > today) return null
    const st = pillState(data?.pill, date)
    return st?.kind === 'rest' ? '休薬' : st?.kind === 'paused' ? 'お休み' : null
  }

  const reset = async () => {
    if (!confirm('この端末の設定を初期化して最初の画面に戻りますか？')) return
    const endpoint = await unsubscribePush().catch(() => null)
    if (endpoint) await api.unsubscribe(endpoint).catch(() => {})
    onChange(null)
  }

  return (
    <Stack spacing={2}>
      <Header title={`${name} さん`} onSettings={() => setSettingsOpen(true)} />

      {error && <Alert severity="error" action={<Button onClick={reload}>再読込</Button>}>{error}</Alert>}

      {!data ? (
        <HeroSkeleton />
      ) : data.today.taken ? (
        <TakenCircle takenAt={data.today.takenAt} />
      ) : pst?.kind === 'rest' ? (
        <RestCircle day={pst.day} total={pst.total} />
      ) : pst?.kind === 'paused' ? (
        <PausedCircle />
      ) : (
        <NotYetCircle />
      )}

      {pst && <PillCard state={pst} />}

      <Card sx={{ p: 1.5 }}>
        <Calendar mark={calendarMark} month={cal.month} records={cal.records} loading={cal.loading} onMonthChange={cal.setMonth} />
      </Card>

      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} fullWidth>
        <DialogTitle sx={{ fontWeight: 900 }}>設定</DialogTitle>
        <DialogContent>
          <Stack spacing={3} divider={<Divider flexItem />}>
            <Section title="通知（2回目以降の時刻に未記録なら届きます）">
              <NotificationSetting who={{ role: 'family', shareCode: state.shareCode }} />
            </Section>
            <Box>
              <Button color="error" size="small" onClick={reset}>この端末の設定を初期化</Button>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setSettingsOpen(false)} color="inherit">閉じる</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
