import { Box, IconButton, Stack, Typography } from '@mui/material'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import { formatDate, todayJST } from '../time.ts'

export default function Header({ title, onSettings }: { title: string; onSettings: () => void }) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', pt: 1 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" color="text.secondary">{formatDate(todayJST())}</Typography>
        <Typography variant="h6" noWrap>{title}</Typography>
      </Box>
      <IconButton aria-label="設定" onClick={onSettings} edge="end">
        <SettingsOutlinedIcon />
      </IconButton>
    </Stack>
  )
}
