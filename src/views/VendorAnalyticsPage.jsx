'use client';
import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import VendorAnalytics from '../components/VendorAnalytics';
import { useAuth } from '../lib/auth';
import { Navigate, RouterLink, useSearchParams } from '../lib/navigation';
import { fetchVendorServices } from '../lib/api';

export default function VendorAnalyticsPage() {
  const { auth, authReady, isAuthenticated } = useAuth();
  const [params] = useSearchParams();
  const [serviceId, setServiceId] = useState(params.get('service_id') || '');
  const [services, setServices] = useState([]);
  const [filtersUnavailable, setFiltersUnavailable] = useState(false);
  const [revision, setRevision] = useState(0);
  const vendor = authReady && isAuthenticated && auth?.userType === 'vendor';
  useEffect(() => {
    if (!vendor) return;
    let active = true;
    fetchVendorServices().then(list => {
      if (active) { setServices(Array.isArray(list) ? list : []); setFiltersUnavailable(false); }
    }).catch(() => { if (active) setFiltersUnavailable(true); });
    return () => { active = false; };
  }, [vendor, revision]);
  if (!authReady) return <Box sx={{ p: 6, textAlign: 'center' }}><CircularProgress aria-label="Loading analytics" /></Box>;
  if (!isAuthenticated) return <Navigate to={`/login?account=vendor&next=${encodeURIComponent(`/analytics${serviceId ? `?service_id=${encodeURIComponent(serviceId)}` : ''}`)}`} replace />;
  if (!vendor) return <Navigate to="/events" replace />;
  return <Stack spacing={3}>
    <Button component={RouterLink} to="/dashboard" color="inherit" startIcon={<ArrowBackRoundedIcon />} sx={{ alignSelf: 'flex-start', px: 0 }}>Dashboard</Button>
    <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" gap={3} alignItems={{ xs: 'stretch', md: 'center' }}>
      <Box><Typography variant="overline" sx={{ color: theme => theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main, fontWeight: 700, letterSpacing: '.14em' }}>BUSINESS INSIGHTS</Typography><Typography component="h1" sx={{ fontSize: { xs: 30, md: 38 }, fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1.2, mt: .5 }}>Analytics</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>Understand how customers find and connect with your business.</Typography></Box>
    <Stack direction="row" gap={1} alignItems="center" sx={{ width: { xs: '100%', md: 310 }, flexShrink: 0 }}>
      <TextField select size="small" label="Service" value={serviceId} onChange={event => setServiceId(event.target.value)} sx={{ minWidth: 180, maxWidth: 420, flex: 1 }}>
        <MenuItem value="">All services</MenuItem>
        {serviceId && !services.some(service => String(service.service_id) === serviceId) && <MenuItem value={serviceId}>Selected service</MenuItem>}
        {services.map(service => <MenuItem key={service.service_id} value={String(service.service_id)}>{service.name || 'Service'}</MenuItem>)}
      </TextField>
      <Button variant="outlined" onClick={() => setRevision(n => n + 1)} aria-label="Refresh analytics" sx={{ minWidth: 44, px: 1, height: 40 }}><RefreshRoundedIcon /></Button>
    </Stack>
    </Stack>
    {filtersUnavailable && <Alert severity="info">Service filters couldn’t load. You can still view your analytics.</Alert>}
    <VendorAnalytics serviceId={serviceId} revision={revision} />
  </Stack>;
}
