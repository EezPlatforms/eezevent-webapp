'use client';
import { useEffect, useState } from 'react';
import { Alert, Box, ButtonBase, Chip, LinearProgress, Paper, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PeopleOutlineRoundedIcon from '@mui/icons-material/PeopleOutlineRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VendorMetricTile from './VendorMetricTile';
import { fetchVendorAnalytics } from '../lib/api';

const panel = { border: '1px solid', borderColor: 'divider', borderRadius: 3, boxShadow: 'none', minWidth: 0 };
const number = value => value == null ? '—' : value.toLocaleString();
const dateLabel = value => new Date(`${value}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const series = [
  { key: 'search_impressions', label: 'Impressions' },
  { key: 'profile_visits', label: 'Visits' },
  { key: 'inquiries', label: 'Inquiries' },
];

function ActivityChart({ daily, metric }) {
  const ceiling = Math.max(4, Math.ceil(Math.max(0, ...daily.map(day => day[metric] || 0)) / 4) * 4);
  const selected = series.find(item => item.key === metric);
  const total = daily.reduce((sum, day) => sum + (day[metric] || 0), 0);
  return <>
    <Stack direction="row" alignItems="baseline" gap={1} sx={{ mt: 3, mb: 3 }}>
      <Typography sx={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.04em' }}>{number(total)}</Typography>
      <Typography variant="body2" color="text.secondary">{selected.label.toLowerCase()} in this period</Typography>
    </Stack>
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <Stack justifyContent="space-between" sx={{ height: 200, minWidth: 26, textAlign: 'right', color: 'text.secondary', fontSize: 11 }} aria-hidden="true">
        <span>{ceiling}</span><span>{ceiling / 2}</span><span>0</span>
      </Stack>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box role="group" aria-label={`Daily ${selected.label.toLowerCase()}`} sx={{ position: 'relative', height: 200, display: 'flex', alignItems: 'end', gap: { xs: '2px', md: '4px' } }}>
          {[0, 50, 100].map(top => <Box key={top} sx={{ position: 'absolute', top: `${top}%`, left: 0, right: 0, borderBottom: '1px dashed', borderColor: 'divider', pointerEvents: 'none' }} />)}
          {daily.map(day => <Tooltip key={day.date} arrow title={`${dateLabel(day.date)} · ${number(day[metric] || 0)} ${selected.label.toLowerCase()}`}>
            <ButtonBase aria-label={`${day.date}: ${day[metric] || 0} ${selected.label.toLowerCase()}`} sx={{ flex: 1, minWidth: 0, height: '100%', alignItems: 'end', borderRadius: '5px 5px 0 0', '&:hover > span, &:focus-visible > span': { opacity: 1 }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 } }}>
              <Box component="span" sx={{ display: 'block', width: '100%', height: `${(day[metric] || 0) / ceiling * 100}%`, minHeight: day[metric] ? 3 : 0, borderRadius: '5px 5px 0 0', bgcolor: theme => theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main, opacity: .85 }} />
            </ButtonBase>
          </Tooltip>)}
        </Box>
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 1.5, color: 'text.secondary', fontSize: 11 }}>
          <span>{daily[0] ? dateLabel(daily[0].date) : ''}</span>
          <span>{daily.length > 2 ? dateLabel(daily[Math.floor(daily.length / 2)].date) : ''}</span>
          <span>{daily.length > 1 ? dateLabel(daily[daily.length - 1].date) : ''}</span>
        </Stack>
      </Box>
    </Box>
    {!total && <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>No {selected.label.toLowerCase()} recorded in this period yet.</Typography>}
  </>;
}

export default function VendorAnalytics({ serviceId = '', revision = 0 }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [metric, setMetric] = useState('search_impressions');
  useEffect(() => {
    let active = true;
    setData(null); setError('');
    fetchVendorAnalytics(days, serviceId).then(value => { if (active) setData(value); })
      .catch(() => { if (active) setError('Unable to load analytics. Please try refreshing.'); });
    return () => { active = false; };
  }, [days, serviceId, revision]);
  const metrics = [
    { label: 'Search impressions', compactNote: 'Visible in search', value: data?.search_impressions, note: 'Visible appearances in search', icon: SearchRoundedIcon, color: 'primary' },
    { label: 'Profile visits', compactNote: 'Public profile visits', value: data?.profile_visits, note: 'Visits to your public profile', icon: VisibilityOutlinedIcon, color: 'warning' },
    { label: 'Unique visitors', compactNote: 'Distinct visitors', value: data?.unique_visitors, note: 'Approximate distinct visitors', icon: PeopleOutlineRoundedIcon, color: 'success' },
    { label: 'Inquiries received', compactNote: 'Successful submissions', value: data?.inquiries, note: 'All successful submissions', icon: ChatBubbleOutlineRoundedIcon, color: 'secondary' },
  ];
  return <Stack spacing={3} component="section" aria-label="Vendor performance">
    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} gap={2}>
      <Box><Typography component="h2" variant="h6" fontWeight={700}>Profile performance</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Your discovery and inquiry activity over the last {days} days.</Typography></Box>
      <ToggleButtonGroup value={days} exclusive onChange={(_event, value) => { if (value) setDays(value); }} aria-label="Analytics period" size="small" sx={{ bgcolor: 'background.paper', borderRadius: 2, p: .5, border: '1px solid', borderColor: 'divider', '& .MuiToggleButton-root': { flex: { xs: 1, sm: 'initial' }, border: 0, borderRadius: '8px !important', px: 2, whiteSpace: 'nowrap', textTransform: 'none', fontWeight: 600 }, '& .Mui-selected, & .Mui-selected:hover': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>
        {[7, 30, 90].map(n => <ToggleButton key={n} value={n} aria-label={`Last ${n} days`} sx={{ '&&.Mui-selected, &&.Mui-selected:hover': { bgcolor: 'primary.main', color: 'primary.contrastText' } }}>{n} days</ToggleButton>)}
      </ToggleButtonGroup>
    </Stack>
    {error ? <Alert severity="warning">{error}</Alert> : <>
      <Box aria-label="Analytics summary" sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1.25, sm: 2 } }}>
        {metrics.map(metric => <VendorMetricTile key={metric.label} {...metric} value={number(metric.value)} loading={!data} />)}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.8fr) minmax(0, 1fr)' }, gap: 3 }}>
        <Paper sx={{ ...panel, p: { xs: 2.5, md: 3 } }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <Box><Typography component="h2" fontWeight={700}>Activity over time</Typography><Typography variant="caption" color="text.secondary">Daily totals · UTC</Typography></Box>
            <ToggleButtonGroup size="small" exclusive value={metric} onChange={(_event, value) => { if (value) setMetric(value); }} aria-label="Chart metric" sx={{ '& .MuiToggleButton-root': { textTransform: 'none', px: 1.25, fontSize: 12 } }}>
              {series.map(item => <ToggleButton key={item.key} value={item.key}>{item.label}</ToggleButton>)}
            </ToggleButtonGroup>
          </Stack>
          {data ? <ActivityChart daily={data.daily || []} metric={metric} /> : <Skeleton variant="rounded" height={280} sx={{ mt: 3 }} />}
        </Paper>
        <Paper sx={{ ...panel, p: { xs: 2.5, md: 3 }, bgcolor: theme => alpha(theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main, .05), borderColor: theme => alpha(theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main, .2) }}>
          <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 1 }}><TrendingUpRoundedIcon sx={{ color: theme => theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main }} /><Typography component="h2" fontWeight={700}>From visits to inquiries</Typography></Stack>
          <Typography variant="body2" color="text.secondary">See how profile interest turns into a conversation.</Typography>
          {data ? <Typography sx={{ fontSize: 48, lineHeight: 1.2, letterSpacing: '-.04em', fontWeight: 800, mt: 3 }}>{data.profile_inquiry_conversion_pct == null ? '—' : `${data.profile_inquiry_conversion_pct}%`}</Typography> : <Skeleton width="60%" height={70} sx={{ mt: 2 }} />}
          <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Visitor conversion</Typography>
          <LinearProgress variant="determinate" value={Math.max(0, Math.min(100, data?.profile_inquiry_conversion_pct || 0))} aria-label="Visitor conversion" sx={{ height: 6, borderRadius: 3, my: 2.5, bgcolor: theme => alpha(theme.palette.primary.light, .3), '& .MuiLinearProgress-bar': { bgcolor: theme => theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main } }} />
          <Stack direction="row" justifyContent="space-between" gap={2} sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 2 }}>
            <Box><Typography variant="h5" fontWeight={800}>{number(data?.attributed_inquiries)}</Typography><Typography variant="caption" color="text.secondary">Inquiries after a profile visit</Typography></Box>
            <Box sx={{ textAlign: 'right' }}><Typography variant="h5" fontWeight={800}>{number(data?.inquiring_visitors)}</Typography><Typography variant="caption" color="text.secondary">Visitors who inquired</Typography></Box>
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>Based on tracked visits and inquiries for the same service within this period.</Typography>
        </Paper>
      </Box>
    </>}
    <Paper sx={{ ...panel, px: { xs: 2, md: 2.5 }, py: 2 }}>
      <Box component="details"><Stack component="summary" direction="row" alignItems="center" gap={1} sx={{ cursor: 'pointer', color: 'text.secondary', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 4 } }}><InfoOutlinedIcon sx={{ fontSize: 18 }} /><Typography variant="body2" fontWeight={600}>How these metrics are counted</Typography><Chip label="UTC dates" size="small" variant="outlined" sx={{ ml: 'auto', fontSize: 11 }} /></Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, lineHeight: 1.8 }}>Impressions count after a card is at least half visible for one second. Unique visitors are approximate per browser or app installation. Visitor conversion is the share of tracked unique profile visitors who submitted an inquiry for the same service in this period, on the same browser or app. Inquiry totals also include untracked submissions. Visit tracking starts with this release.</Typography>
      </Box>
    </Paper>
  </Stack>;
}
