'use client';
import { Avatar, Box, Paper, Skeleton, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { RouterLink } from '../lib/navigation';

export const metricIconBadgeSx = (theme, color = 'primary') => {
  const dark = theme.palette.mode === 'dark';
  const foreground = dark && color === 'primary' ? theme.palette.primary.light : theme.palette[color].main;
  return {
    color: foreground,
    bgcolor: dark ? theme.palette.background.default : alpha(foreground, .1),
    border: '1px solid',
    borderColor: alpha(foreground, dark ? .3 : .12),
  };
};

export default function VendorMetricTile({ label, compactLabel = label, value, note, compactNote = note, icon: Icon, color = 'primary', to, loading = false }) {
  return <Paper component={to ? RouterLink : 'div'} {...(to ? { to } : {})} aria-label={loading ? `${label}: loading` : `${label}: ${value}. ${note}`} aria-busy={loading}
    sx={{ border: '1px solid', borderColor: 'divider', boxShadow: 'none', minWidth: 0, p: { xs: 1.75, sm: 2.5, lg: 3 }, borderRadius: { xs: 2.5, sm: 3 }, position: 'relative', color: 'text.primary', textDecoration: 'none', ...(to ? { '&:hover': { borderColor: 'text.secondary' }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.light', outlineOffset: 3 } } : {}) }}>
    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={.75}>
      <Typography color="text.secondary" fontWeight={600} sx={{ fontSize: { xs: 12, sm: 14 }, lineHeight: 1.35, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>{compactLabel}</Box>
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{label}</Box>
      </Typography>
      <Avatar variant="rounded" sx={theme => ({ ...metricIconBadgeSx(theme, color), width: { xs: 28, sm: 36 }, height: { xs: 28, sm: 36 }, flexShrink: 0, borderRadius: 2, '& .MuiSvgIcon-root': { fontSize: { xs: 17, sm: 20 } } })}><Icon /></Avatar>
    </Stack>
    {loading ? <Skeleton width="60%" sx={{ height: { xs: 32, sm: 37, lg: 42 }, my: { xs: .75, sm: 1 } }} /> : <Typography sx={{ fontSize: { xs: 28, sm: 32, lg: 36 }, lineHeight: 1.15, fontWeight: 700, letterSpacing: '-.03em', my: { xs: .75, sm: 1 }, overflowWrap: 'anywhere' }}>{value}</Typography>}
    <Typography color="text.secondary" sx={{ fontSize: { xs: 11, sm: 12 }, lineHeight: 1.4 }}>
      <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>{compactNote}</Box>
      <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{note}</Box>
    </Typography>
  </Paper>;
}
