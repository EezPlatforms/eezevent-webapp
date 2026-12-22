"use client";
import { useEffect, useRef, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material';
import { AdminSection, adminGridSx } from './BusinessAdminLayout';
import SpaceImagePlaceholder from './SpaceImagePlaceholder';
import { fetchVenueSpaces, fetchVenueBookingOptions, saveVenueSpace, saveVenueBookingOption, uploadVenueSpaceImage, deleteVenueSpaceImage } from '../lib/api';
import { formatVenuePrice, venueOptionPayload, venueSpacePayload, validateVenueSpaceImage } from '../lib/venueSpaces';

const cardGridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 };
const emptyDraft = { name: '', description: '', capacity: '', setup_minutes: '0', cleanup_minutes: '0', active: true, space_ids: [], price_amount: '', currency: 'USD', image_file: null, remove_image: false };
const replaceItem = (items, saved) => [...items.filter(item => item.id !== saved.id), saved].sort((a, b) => a.id - b.id);

function SpaceImage({ url, name }) {
  const [failedUrl, setFailedUrl] = useState(null);
  if (!url || failedUrl === url) return <SpaceImagePlaceholder />;
  return <Box sx={{ aspectRatio: '16 / 9', bgcolor: 'action.hover', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>
    <Box component="img" src={url} alt={name || 'Space image preview'} onError={() => setFailedUrl(url)} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  </Box>;
}

export default function VenueSpaceManager({ serviceId, onBusyChange }) {
  const [spaces, setSpaces] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [editor, setEditor] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!draft.image_file) { setPreview(''); return; }
    const url = URL.createObjectURL(draft.image_file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [draft.image_file]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; onBusyChange?.(false); };
  }, [onBusyChange]);
  useEffect(() => {
    let active = true;
    setLoading(true); setLoadError('');
    Promise.all([fetchVenueSpaces(serviceId), fetchVenueBookingOptions(serviceId)])
      .then(([nextSpaces, nextOptions]) => { if (active) { setSpaces(nextSpaces); setOptions(nextOptions); } })
      .catch(err => { if (active) setLoadError(err.message || 'Unable to load venue spaces.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [serviceId, attempt]);
  const openEditor = (kind, item = null) => {
    setError(''); setMessage(''); setEditor({ kind, item });
    setDraft({ ...emptyDraft, ...item, description: item?.description || '', price_amount: item?.price_amount ?? '', currency: item?.currency || 'USD', space_ids: item?.space_ids || [] });
  };
  const close = () => { if (!busyRef.current) { setEditor(null); setDraft(emptyDraft); } };
  const change = (key, value) => setDraft(current => ({ ...current, [key]: value }));
  const blockers = editor?.kind === 'space' && editor.item
    ? options.filter(option => option.active && option.space_ids.includes(editor.item.id)) : [];
  const save = async event => {
    event.preventDefault(); event.stopPropagation();
    if (busyRef.current) return;
    setError('');
    let payload;
    try {
      if (editor.kind === 'space') validateVenueSpaceImage(draft.image_file);
      payload = editor.kind === 'space' ? venueSpacePayload(draft) : venueOptionPayload(draft, spaces);
    }
    catch (err) { setError(err.message); return; }
    busyRef.current = true; setBusy(true); onBusyChange?.(true);
    let detailsSaved = false;
    try {
      let saved = editor.kind === 'space'
        ? await saveVenueSpace(serviceId, editor.item?.id, payload)
        : await saveVenueBookingOption(serviceId, editor.item?.id, payload);
      if (!mounted.current) return;
      if (editor.kind === 'space') {
        detailsSaved = true;
        setSpaces(current => replaceItem(current, saved));
        // Retain the saved ID if the following image request fails, including on creation.
        setEditor(current => ({ ...current, item: saved }));
        if (draft.image_file) saved = await uploadVenueSpaceImage(serviceId, saved.id, draft.image_file);
        else if (draft.remove_image) saved = await deleteVenueSpaceImage(serviceId, saved.id);
        if (!mounted.current) return;
        setSpaces(current => replaceItem(current, saved));
      } else setOptions(current => replaceItem(current, saved));
      setMessage(editor.kind === 'space' ? 'Space saved.' : 'Booking option saved.');
      setEditor(null);
      setDraft(emptyDraft);
    } catch (err) {
      if (mounted.current) setError(`${detailsSaved ? 'Space details saved, but the image change failed. Retry Save space. ' : ''}${err.message || 'Unable to save. Please try again.'}`);
    }
    finally {
      busyRef.current = false;
      if (mounted.current) { setBusy(false); onBusyChange?.(false); }
    }
  };
  const nameFor = id => spaces.find(space => space.id === id)?.name || `Space ${id}`;
  const renderCard = (item, kind) => <Card key={item.id} component="article" elevation={0} sx={{ border: 'var(--eez-border-1)', borderRadius: 3, minWidth: 0 }}>
    {kind === 'space' && <SpaceImage url={item.image_url} name={item.name} />}
    <CardContent><Stack spacing={1.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
        <Typography component="h3" variant="subtitle1" fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{item.name}</Typography>
        <Chip size="small" label={item.active ? 'Active' : 'Inactive'} color={item.active ? 'success' : 'default'} variant="outlined" />
      </Stack>
      <Typography variant="body2">Up to {item.capacity} guests</Typography>
      {item.description && <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.description}</Typography>}
      {kind === 'space' ? <Typography variant="body2" color="text.secondary">Setup: {item.setup_minutes} min · Cleanup: {item.cleanup_minutes} min</Typography> : <>
        <Stack direction="row" gap={1} flexWrap="wrap">{item.space_ids.map(id => <Chip key={id} label={nameFor(id)} size="small" sx={{ maxWidth: '100%' }} />)}</Stack>
        <Typography variant="body2">{formatVenuePrice(item)}{item.price_amount != null ? ' per booking' : ''}</Typography>
      </>}
      <Box><Button disabled={busy} onClick={() => openEditor(kind, item)} aria-label={`Edit ${kind === 'space' ? 'space' : 'booking option'} ${item.name}`}>Edit {kind === 'space' ? 'space' : 'option'}</Button></Box>
    </Stack></CardContent>
  </Card>;
  if (loading) return <CircularProgress aria-label="Loading venue spaces" />;
  if (loadError) return <Alert severity="error" action={<Button onClick={() => setAttempt(value => value + 1)}>Retry</Button>}>{loadError}</Alert>;
  return <Stack spacing={3}>
    {message && <Alert severity="success" role="status">{message}</Alert>}
    <Typography variant="body2" color="text.secondary">Add the spaces at your venue, then create options for individual spaces or combinations. Each change saves separately from your service details.</Typography>
    <AdminSection title="Venue spaces" subtitle="List the rooms and areas you can offer independently." action={<Button variant="outlined" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }} disabled={busy} onClick={() => openEditor('space')}>Add space</Button>}>
      {spaces.length ? <Box sx={cardGridSx}>{spaces.map(item => renderCard(item, 'space'))}</Box> : <Typography color="text.secondary">No spaces yet. Add your first ballroom, meeting room, terrace, or other venue space.</Typography>}
    </AdminSection>
    <AdminSection title="Booking options" subtitle="Offer one space or combine spaces for a larger party. Set the guest capacity for each arrangement." action={<Button variant="outlined" sx={{ whiteSpace: 'nowrap', flexShrink: 0 }} disabled={busy || !spaces.length} onClick={() => openEditor('option')}>Add option</Button>}>
      {options.length ? <Box sx={cardGridSx}>{options.map(item => renderCard(item, 'option'))}</Box> : <Typography color="text.secondary">{spaces.length ? 'Create an option for an individual space or select multiple spaces to offer them together.' : 'Add a space first, then create your booking options.'}</Typography>}
    </AdminSection>
    <Dialog open={Boolean(editor)} onClose={close} fullWidth maxWidth="sm" aria-labelledby="venue-editor-title">
      <Box component="form" sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }} onSubmit={save} onInvalidCapture={event => event.stopPropagation()}>
        <DialogTitle id="venue-editor-title">{editor?.item ? 'Edit' : 'Add'} {editor?.kind === 'space' ? 'space' : 'booking option'}</DialogTitle>
        <DialogContent dividers><Stack spacing={2.5}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField autoFocus required fullWidth label={editor?.kind === 'space' ? 'Space name' : 'Option name'} value={draft.name} disabled={busy} inputProps={{ maxLength: 255 }} onChange={e => change('name', e.target.value)} />
          <TextField fullWidth label="Description (optional)" multiline minRows={3} value={draft.description} disabled={busy} inputProps={{ maxLength: 10000 }} onChange={e => change('description', e.target.value)} />
          {editor?.kind === 'space' && <Stack spacing={1.5}>
            <Typography component="h3" variant="subtitle2">Space image (optional)</Typography>
            <Box sx={{ borderRadius: 2, overflow: 'hidden', border: 'var(--eez-border-1)' }}><SpaceImage url={preview || (draft.remove_image ? null : draft.image_url)} name={draft.name} /></Box>
            <Typography variant="body2" color="text.secondary">JPG, PNG, or WebP · Up to 5 MB. Image changes are applied when you save the space.</Typography>
            <Stack direction="row" gap={1} flexWrap="wrap">
              <Button component="label" variant="outlined" disabled={busy}>{preview || (draft.image_url && !draft.remove_image) ? 'Replace image' : 'Choose image'}
                <input hidden type="file" aria-label="Choose space image" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
                  const file = event.target.files?.[0]; event.target.value = ''; if (!file) return;
                  try { validateVenueSpaceImage(file); setError(''); setDraft(current => ({ ...current, image_file: file, remove_image: false })); }
                  catch (err) { setError(err.message); }
                }} />
              </Button>
              {(draft.image_file || (draft.image_url && !draft.remove_image)) && <Button disabled={busy} color="error" onClick={() => setDraft(current => ({ ...current, image_file: null, remove_image: Boolean(current.image_url) }))}>Remove image</Button>}
              {(draft.image_file || draft.remove_image) && <Button disabled={busy} onClick={() => setDraft(current => ({ ...current, image_file: null, remove_image: false }))}>Undo image change</Button>}
            </Stack>
            {draft.image_file && <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{draft.image_file.name}</Typography>}
          </Stack>}
          {editor?.kind === 'option' && <Autocomplete multiple disableCloseOnSelect options={spaces} disabled={busy} value={spaces.filter(space => draft.space_ids.includes(space.id))}
            getOptionLabel={space => `${space.name}${space.active ? '' : ' (inactive)'}`} isOptionEqualToValue={(a, b) => a.id === b.id}
            getOptionDisabled={space => (draft.active && !space.active) || (draft.space_ids.length >= 100 && !draft.space_ids.includes(space.id))}
            onChange={(_, selected) => setDraft(current => ({
              ...current,
              space_ids: selected.map(space => space.id),
              capacity: selected.length ? selected.reduce((total, space) => total + Number(space.capacity), 0) : '',
            }))}
            renderOption={(props, space, { selected }) => { const { key, ...rest } = props; return <li key={key} {...rest}><Checkbox checked={selected} tabIndex={-1} sx={{ mr: 1 }} />{space.name}{space.active ? '' : ' (inactive)'}</li>; }}
            renderInput={params => <TextField {...params} label="Included spaces" helperText="Choose one space, or several to offer them together." />} />}
          <TextField required fullWidth type="number" label="Guest capacity" value={draft.capacity} disabled={busy} inputProps={{ min: 1, max: 2147483647, step: 1 }} onChange={e => change('capacity', e.target.value)} helperText={editor?.kind === 'option' ? 'Defaults to the total capacity of the selected spaces. Adjust it for this arrangement; changing spaces recalculates the total.' : 'Maximum guests this space can accommodate.'} />
          {editor?.kind === 'space' ? <Box sx={adminGridSx}>
            {[['setup_minutes', 'Setup time (minutes)'], ['cleanup_minutes', 'Cleanup time (minutes)']].map(([key, label]) => <TextField key={key} required fullWidth type="number" label={label} value={draft[key]} disabled={busy} inputProps={{ min: 0, max: 10080, step: 1 }} onChange={e => change(key, e.target.value)} />)}
          </Box> : <Box sx={adminGridSx}>
            <TextField fullWidth label="Price per booking (optional)" value={draft.price_amount} disabled={busy} inputProps={{ inputMode: 'decimal', maxLength: 13 }} onChange={e => change('price_amount', e.target.value)} helperText="Leave blank for a custom quote." />
            <TextField fullWidth label="Currency" value={draft.currency} disabled={busy || !String(draft.price_amount).trim()} required={Boolean(String(draft.price_amount).trim())} inputProps={{ maxLength: 3, pattern: '[A-Z]{3}' }} onChange={e => change('currency', e.target.value.toUpperCase())} helperText="Three-letter code, e.g. USD." />
          </Box>}
          <FormControlLabel label="Active" control={<Switch checked={draft.active} disabled={busy || (draft.active && blockers.length > 0)} onChange={(_, value) => change('active', value)} />} />
          {blockers.length > 0 && <Alert severity="info">To deactivate this space, first deactivate these booking options: {blockers.map(option => option.name).join(', ')}.</Alert>}
          {!draft.active && <Typography variant="body2" color="text.secondary">Inactive {editor?.kind === 'space' ? 'spaces cannot be added to active booking options' : 'options remain saved so you can activate them later'}.</Typography>}
        </Stack></DialogContent>
        <DialogActions><Button disabled={busy} onClick={close}>Cancel</Button><Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving…' : editor?.kind === 'space' ? 'Save space' : 'Save option'}</Button></DialogActions>
      </Box>
    </Dialog>
  </Stack>;
}
