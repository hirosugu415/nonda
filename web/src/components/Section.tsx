import { Box, Typography } from '@mui/material'

export default function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box>
      <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', color: 'text.secondary', mb: 1.25 }}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}
