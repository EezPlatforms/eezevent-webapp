"use client";
import { useEffect, useState } from 'react';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { fetchEntityLogo, uploadEntityLogo, deleteEntityLogo } from '../lib/api';

export default function LogoUpload({ kind, id, disabled = false, onBusyChange }) {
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
  return <Stack spacing={1.5}>
    <Typography component="h3" variant="subtitle1" fontWeight={700}>{kind === 'business' ? 'Business logo' : 'Service logo'}</Typography>
    <Typography variant="body2" color="text.secondary">{kind === 'service' ? 'Optional. Uses your business logo when no service logo is uploaded. ' : ''}PNG, JPEG or WebP · Maximum 500 KB.</Typography>
    {!id ? <Typography variant="body2">Save this {kind} first to upload a logo.</Typography> : <>
      {url && <Box component="img" src={url} alt={`${kind} logo preview`} sx={{ width: 96, height: 96, objectFit: 'contain', borderRadius: 2, bgcolor: 'background.paper', border: 1, borderColor: 'divider' }} />}
      <Stack direction="row" gap={1}>
        <Button component="label" variant="outlined" disabled={busy || disabled}>{busy ? 'Updating…' : url ? 'Replace logo' : 'Upload logo'}
          <input hidden type="file" accept="image/png,image/jpeg,image/webp" disabled={busy || disabled} onChange={e => {
            const file = e.target.files?.[0]; e.target.value = '';
            if (!file) return;
            if (file.size > 500 * 1024) { setError('Logo must be 500 KB or smaller.'); return; }
            run(() => uploadEntityLogo(kind, id, file));
          }} />
        </Button>
        {url && <Button disabled={busy || disabled} color="error" onClick={() => run(() => deleteEntityLogo(kind, id))}>Remove logo</Button>}
      </Stack>
    </>}
    {error && <Alert severity="error">{error}</Alert>}
  </Stack>;
}
