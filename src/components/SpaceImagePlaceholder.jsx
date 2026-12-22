import { Stack, Typography } from '@mui/material';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';

export default function SpaceImagePlaceholder({ sx }) {
  return <Stack role="img" aria-label="Space image not provided" alignItems="center" justifyContent="center" spacing={1} sx={{ width: '100%', aspectRatio: '16 / 9', bgcolor: 'action.hover', color: 'text.secondary', ...sx }}>
    <MeetingRoomOutlinedIcon aria-hidden="true" sx={{ fontSize: 48 }} />
    <Typography variant="body2">No image yet</Typography>
  </Stack>;
}
