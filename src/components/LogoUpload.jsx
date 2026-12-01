"use client";
import { useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { fetchEntityLogo, uploadEntityLogo, deleteEntityLogo } from '../lib/api';

export default function LogoUpload({ kind, id, disabled = false, onBusyChange, compact = false }) {
  const [url, setUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setUrl(null); setError('');
    if (id) fetchEntityLogo(kind, id).then(data => { if (active) setUrl(data.logo_url); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [kind, id]);
  const run = async action => {
    setBusy(true); onBusyChange?.(true); setError('');
    try { setUrl((await action()).logo_url); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); onBusyChange?.(false); }
  };
  return <Stack spacing={1.5} sx={compact ? { display: 'grid', gridTemplateColumns: '72px minmax(0, 1fr)', gridTemplateAreas: '"logo title" "logo help" "logo actions"', columnGap: 1.5, rowGap: .5, alignContent: 'start', '& > *': { marginTop: '0 !important' } } : { p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2, bgcolor: 'background.paper' }}>
    <Typography component="h3" variant="subtitle1" fontWeight={700} sx={compact ? { gridArea: 'title' } : undefined}>{kind === 'business' ? 'Business logo' : 'Service logo'}</Typography>
    <Typography variant={compact ? "caption" : "body2"} color="text.secondary" sx={compact ? { gridArea: 'help' } : undefined}>{kind === 'service' ? 'Optional. Uses your business logo when no service logo is uploaded. ' : ''}PNG, JPEG or WebP · Maximum 500 KB.</Typography>
    {url ? <Box component="img" src={url} alt={`${kind} logo preview`} sx={{ width: compact ? 72 : 112, height: compact ? 72 : 112, ...(compact && { gridArea: 'logo' }), objectFit: 'contain', borderRadius: 2, border: '2px solid', borderColor: 'common.white' }} /> : <Box sx={{ width: compact ? 72 : 112, height: compact ? 72 : 112, ...(compact && { gridArea: 'logo' }), display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed', borderColor: 'text.secondary', borderRadius: 2, bgcolor: 'action.hover' }}><Typography variant="body2" color="text.secondary" fontWeight={700}>Add logo</Typography></Box>}
    {!id && <Typography variant="body2">Save this {kind} first to upload a logo.</Typography>}
    <>
      <Stack direction="row" flexWrap="wrap" gap={.5} sx={compact ? { gridArea: 'actions' } : undefined}>
        <Button size={compact ? "small" : "medium"} component="label" variant="contained" disabled={!id || busy || disabled}>{busy ? 'Updating…' : url ? 'Replace logo' : 'Upload logo'}
          <input hidden type="file" accept="image/png,image/jpeg,image/webp" disabled={!id || busy || disabled} onChange={e => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            if (file.size > 500 * 1024) { setError('Logo must be 500 KB or smaller.'); return; }
            run(() => uploadEntityLogo(kind, id, file));
          }} />
        </Button>
        {url && <Button size={compact ? "small" : "medium"} disabled={!id || busy || disabled} color="error" onClick={() => run(() => deleteEntityLogo(kind, id))}>Remove logo</Button>}
      </Stack>
    </>
    {error && <Alert severity="error" sx={compact ? { gridColumn: '1 / -1' } : undefined}>{error}</Alert>}
  </Stack>;
}
