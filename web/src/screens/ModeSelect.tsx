import { Box, Card, CardActionArea, CardContent, Stack, Typography } from '@mui/material'
import MedicationIcon from '@mui/icons-material/Medication'
import FavoriteIcon from '@mui/icons-material/Favorite'

export default function ModeSelect({ onSelect }: { onSelect: (m: 'patient' | 'family') => void }) {
  return (
    <Stack spacing={3} sx={{ pt: 6 }}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h3" color="primary" sx={{ fontWeight: 800 }}>のんだ</Typography>
        <Typography color="text.secondary">毎日のお薬をワンタップで記録</Typography>
      </Box>
      <Typography variant="h6" sx={{ textAlign: 'center' }}>どちらで使いますか？</Typography>
      <Card>
        <CardActionArea onClick={() => onSelect('patient')}>
          <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center', py: 3 }}>
            <MedicationIcon color="primary" sx={{ fontSize: 48 }} />
            <Box>
              <Typography variant="h6">自分で記録する</Typography>
              <Typography variant="body2" color="text.secondary">
                お薬を飲む本人用。決まった時間に通知が届きます
              </Typography>
            </Box>
          </CardContent>
        </CardActionArea>
      </Card>
      <Card>
        <CardActionArea onClick={() => onSelect('family')}>
          <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center', py: 3 }}>
            <FavoriteIcon color="secondary" sx={{ fontSize: 48 }} />
            <Box>
              <Typography variant="h6">家族・彼氏モード</Typography>
              <Typography variant="body2" color="text.secondary">
                見守る人用。飲んだか確認でき、飲み忘れていたら通知が届きます
              </Typography>
            </Box>
          </CardContent>
        </CardActionArea>
      </Card>
    </Stack>
  )
}
