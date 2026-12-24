"use client";
import { useState } from 'react';
import { Box, Button, ButtonBase, Chip, Paper, Stack, Typography } from '@mui/material';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { normalizeAssetUrl } from '../lib/api';
import { bookingOptionImages, formatVenuePrice, venueViewerItems } from '../lib/venueSpaces';
import VendorMediaCarousel from './VendorMediaCarousel';
import SpaceImagePlaceholder from './SpaceImagePlaceholder';

const gridSx = { display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 2 };
const itemSx = { border: 'var(--eez-border-7)', backgroundColor: 'var(--eez-surface-17)', boxShadow: 'none', borderRadius: 2, overflow: 'hidden', minWidth: 0 };
const descriptionSx = { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' };

export default function PublicVenueSpaces({ spaces, options, cardSx, titleSx, selectedOptionId, onSelectOption, section = 'all', compact = false }) {
  const [viewer, setViewer] = useState(null);
  const [failedImages, setFailedImages] = useState({});
  if (!spaces.length) return null;
  const groups = venueViewerItems(spaces, options);
  const viewerItems = (groups[viewer?.kind] || []).map(item => ({ ...item, url: normalizeAssetUrl(item.url) }));
  const nameFor = id => spaces.find(space => space.id === id)?.name;
  return <Stack spacing={3}>
    {section !== 'options' && <Paper component="section" id="spaces" sx={cardSx}>
    <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2.5 }}><MeetingRoomOutlinedIcon sx={{ color: 'text.secondary', fontSize: 28 }} /><Typography component="h2" sx={{ ...titleSx, mb: 0 }}>Venue spaces</Typography></Stack>
    <Typography color="text.secondary" sx={{ mb: 2.5 }}>Explore the individual spaces at this venue.</Typography>
    <Box sx={compact ? { ...gridSx, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } } : gridSx}>
      {spaces.map((space, index) => <Paper component="article" key={space.id} sx={itemSx}>
        <ButtonBase aria-label={`View ${space.name} details`} onClick={() => setViewer({ kind: 'spaces', index })} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', textAlign: 'left', width: '100%', height: '100%', ...(compact && { display: 'grid', gridTemplateColumns: '88px minmax(0, 1fr)', alignItems: 'center', gap: 1.5, p: 1.25, '&:hover': { bgcolor: 'action.hover' } }) }}>
        {space.image_url && failedImages[space.id] !== space.image_url ? <Box>
          <Box component="img" src={normalizeAssetUrl(space.image_url)} alt={space.name} loading="lazy" onError={() => setFailedImages(current => ({ ...current, [space.id]: space.image_url }))} sx={{ display: 'block', width: '100%', aspectRatio: compact ? '1 / 1' : '16 / 9', borderRadius: compact ? 1 : 0, objectFit: 'cover' }} />
        </Box> : <SpaceImagePlaceholder sx={compact ? { aspectRatio: '1 / 1', borderRadius: 1 } : undefined} />}
        <Stack spacing={.5} sx={{ p: compact ? 0 : 2, minWidth: 0 }}>
          <Typography component="h3" variant="h6" sx={{ overflowWrap: 'anywhere', ...(compact && { fontSize: 15, lineHeight: 1.35 }) }}>{space.name}</Typography>
          <Typography variant={compact ? "body2" : "body1"} color={compact ? "text.secondary" : "text.primary"} fontWeight={compact ? 400 : 600}>Up to {space.capacity} guests</Typography>
          {space.description && <Typography color="text.secondary" sx={{ ...descriptionSx, ...(compact && { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 12, lineHeight: 1.4 }) }}>{space.description}</Typography>}
        </Stack>
        </ButtonBase>
      </Paper>)}
    </Box>
    </Paper>}
    {section !== 'spaces' && options.length > 0 && <Paper component="section" id="booking-options" sx={cardSx}>
      <Stack direction="row" alignItems="center" gap={1.5} sx={{ mb: 2.5 }}><LayersOutlinedIcon sx={{ color: 'text.secondary', fontSize: 28 }} /><Typography component="h2" sx={{ ...titleSx, mb: 0 }}>Booking options</Typography></Stack>
      <Typography color="text.secondary" sx={{ mb: 2.5 }}>Compare the arrangements, included spaces, and pricing for your event.</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: compact ? { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' } : '1fr', gap: 2 }}>{options.map((option, index) => <Paper component="article" key={option.id} elevation={0} sx={{ border: 'var(--eez-border-7)', bgcolor: 'action.hover', borderRadius: 2, overflow: 'hidden', minWidth: 0, ...(compact && { display: 'flex', flexDirection: 'column' }) }}>
        <ButtonBase aria-label={`View ${option.name} details`} onClick={() => setViewer({ kind: 'options', index })} sx={{ display: 'grid', gridTemplateColumns: compact ? 'minmax(0, 1fr)' : { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) minmax(200px, 25%)' }, textAlign: 'left', width: '100%', ...(compact && { flex: 1, alignContent: 'space-between' }), '&:hover': { bgcolor: 'action.hover' } }}>
          <Stack spacing={compact ? 1 : 1.5} sx={{ p: compact ? 1.5 : { xs: 2, md: 2.5 }, minWidth: 0 }}>
            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
              <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: '.08em', lineHeight: 1.5 }}>{option.space_ids.length > 1 ? 'Combined spaces' : 'Single space'}</Typography>
              <Chip icon={<PeopleOutlineIcon />} label={`Up to ${option.capacity} guests`} size="small" variant="outlined" />
            </Stack>
            <Typography component="h3" variant="h6" fontWeight={700} sx={{ overflowWrap: 'anywhere', fontSize: compact ? 17 : undefined }}>{option.name}</Typography>
            {compact ? <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>Includes {option.space_ids.map(nameFor).filter(Boolean).join(' + ')}</Typography> : <Box><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Includes</Typography><Stack direction="row" gap={1} flexWrap="wrap">{option.space_ids.map(id => <Chip key={id} label={nameFor(id)} size="small" sx={{ maxWidth: '100%', bgcolor: 'background.paper' }} />)}</Stack></Box>}
            {option.description && <Typography color="text.secondary" sx={descriptionSx}>{option.description}</Typography>}
          </Stack>
          <Stack spacing={1} justifyContent="center" alignItems={compact ? 'flex-start' : { xs: 'flex-start', md: 'flex-end' }} sx={{ p: compact ? 1.5 : { xs: 2, md: 2.5 }, minWidth: 0, borderTop: compact ? 'var(--eez-border-7)' : { xs: 'var(--eez-border-7)', md: 0 }, borderLeft: compact ? 0 : { xs: 0, md: 'var(--eez-border-7)' }, alignSelf: 'stretch', bgcolor: 'background.paper' }}>
            <Typography variant="h6" fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{formatVenuePrice(option)}</Typography>
            {option.price_amount != null && <Typography variant="body2" color="text.secondary">per booking</Typography>}
            {!compact && <Stack direction="row" alignItems="center" gap={1} sx={{ pt: .5 }}><Typography variant="body2" fontWeight={600}>View option</Typography><ArrowForwardRoundedIcon sx={{ fontSize: 18 }} /></Stack>}
          </Stack>
        </ButtonBase>
        {onSelectOption && <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap" sx={{ px: compact ? 1.5 : 2.5, py: compact ? 1 : 1.5, borderTop: 'var(--eez-border-7)' }}>
          {(!compact || String(selectedOptionId) === String(option.id)) && <Typography variant="body2" color="text.secondary">{String(selectedOptionId) === String(option.id) ? 'Selected for inquiry' : 'Ask about this arrangement'}</Typography>}
          <Button fullWidth={compact} size={compact ? "small" : "medium"} variant="outlined" onClick={() => onSelectOption(option.id)} aria-label={`Inquire about ${option.name}`}>Inquire about this option</Button>
        </Stack>}
      </Paper>)}</Box>
    </Paper>}
    <VendorMediaCarousel compact={viewer?.kind === 'options'} renderDetails={viewer?.kind === 'options' ? () => {
      const option = options[viewer.index];
      return <Stack spacing={1.5}>
        <Typography component="h3" variant="h6" fontWeight={700}>{option.name}</Typography>
        <Chip icon={<PeopleOutlineIcon />} label={`Up to ${option.capacity} guests`} variant="outlined" sx={{ alignSelf: 'flex-start' }} />
        <Box><Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Included spaces</Typography><Stack direction="row" gap={1} flexWrap="wrap">{option.space_ids.map(id => <Chip key={id} label={nameFor(id)} size="small" sx={{ maxWidth: '100%', height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal', py: .5 } }} />)}</Stack></Box>
        {option.description && <Typography variant="body2" color="text.secondary" sx={descriptionSx}>{option.description}</Typography>}
        <Box sx={{ borderTop: 'var(--eez-border-7)', pt: 1.5 }}><Typography fontWeight={700}>{formatVenuePrice(option)}</Typography>{option.price_amount != null && <Typography variant="body2" color="text.secondary">per booking</Typography>}</Box>
      </Stack>;
    } : undefined} renderMedia={viewer?.kind === 'options' ? () => <BookingOptionCollage images={bookingOptionImages(options[viewer.index], spaces)} /> : undefined} items={viewerItems} index={viewer?.index ?? -1} label={viewer?.kind === 'options' ? 'Booking options' : 'Venue spaces'} emptyImage={<SpaceImagePlaceholder sx={{ height: { xs: '42vh', md: '58vh' }, aspectRatio: 'auto' }} />} footer={viewer?.kind === 'options' && onSelectOption && options[viewer.index] ? <Button variant="contained" onClick={() => { const id = options[viewer.index].id; setViewer(null); onSelectOption(id); }}>Inquire about this option</Button> : null} onChange={index => setViewer(current => current ? { ...current, index } : null)} onClose={() => setViewer(null)} />
  </Stack>;
}

function BookingOptionCollage({ images }) {
  const [failed, setFailed] = useState({});
  const available = images.filter(image => !failed[image.url]);
  if (!available.length) return <SpaceImagePlaceholder sx={{ height: '100%', aspectRatio: 'auto' }} />;
  return <Box aria-label="Photos of included spaces" sx={{ display: 'grid', gridTemplateColumns: available.length === 1 ? '1fr' : 'repeat(2, minmax(0, 1fr))', gridAutoRows: available.length === 1 ? '100%' : 'minmax(160px, 1fr)', height: '100%', boxSizing: 'border-box', overflowY: 'auto', gap: 1, p: 1 }}>
    {available.map((image, index) => <Box key={image.id} sx={{ position: 'relative', minWidth: 0, minHeight: 0, gridColumn: available.length % 2 === 1 && index === available.length - 1 ? '1 / -1' : 'auto' }}>
      <Box sx={{ position: 'relative', width: '100%', height: '100%', maxWidth: '100%', borderRadius: 1, overflow: 'hidden' }}>
      <Box component="img" src={normalizeAssetUrl(image.url)} alt={image.name} onError={() => setFailed(current => ({ ...current, [image.url]: true }))} sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
      <Typography sx={{ position: 'absolute', bottom: 8, left: 8, maxWidth: 'calc(100% - 16px)', boxSizing: 'border-box', px: 1, py: .5, borderRadius: 1, bgcolor: 'background.paper', color: 'text.primary', typography: 'body2', overflowWrap: 'anywhere', maxHeight: 'calc(100% - 16px)', overflowY: 'auto' }}>{image.name}</Typography>
      </Box>
    </Box>)}
  </Box>;
}
