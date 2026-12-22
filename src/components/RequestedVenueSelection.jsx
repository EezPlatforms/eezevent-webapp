import { Box, Chip, Paper, Stack, Typography } from '@mui/material';

export default function RequestedVenueSelection({ selection }) {
  if (!selection) return null;
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
    <Stack spacing={1}>
      <Typography variant="overline" color="text.secondary">Requested spaces</Typography>
      <Typography fontWeight={700}>{selection.option_name}</Typography>
      <Box><Stack direction="row" gap={1} flexWrap="wrap">{selection.spaces.map(space => <Chip key={space.id} size="small" label={space.name} sx={{ maxWidth: '100%' }} />)}</Stack></Box>
      <Typography variant="body2" color="text.secondary">{selection.requested_guest_count > 0 ? `${selection.requested_guest_count} guests · ` : ''}Capacity {selection.capacity}</Typography>
    </Stack>
  </Paper>;
}
