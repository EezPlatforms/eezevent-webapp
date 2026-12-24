"use client";
import { useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import { fetchPublicAvailabilityCalendar } from '../lib/api';
import { calendarCells, currentMonth, monthLabel, shiftMonth, WEEKDAYS, calendarDayLabel, initialCalendarDate, bookedRangeLabel, bookedSpacesLabel, bookedRangeKey } from '../lib/publicCalendar';

export default function PublicAvailabilityCalendar({ service, cardSx }) {
  if (service?.show_availability !== true || service.can_receive_inquiries !== true || service.is_draft || service.status !== 'active') return null;
  return <Calendar key={service.service_id} serviceId={service.service_id} cardSx={cardSx} />;
}
function Calendar({ serviceId, cardSx }) {
  const [month, setMonth] = useState(currentMonth);
  const [option, setOption] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [state, setState] = useState(null);
  const [options, setOptions] = useState([]);
  const [retry, setRetry] = useState(0);
  const key = `${serviceId}:${month}:${option}:${retry}`;
  const current = state?.key === key ? state : null;
  const selectedDay = current?.data?.days.find(day => day.date === selectedDate);
  useEffect(() => {
    let active = true;
    fetchPublicAvailabilityCalendar(serviceId, month, option).then(data => {
      if (active) { setState({ key, data }); setOptions(data.booking_options); setSelectedDate(previous => data.days.some(day => day.date === previous) ? previous : initialCalendarDate(data)); }
    }).catch(error => { if (active) setState({ key, error: error.message || 'Unable to load availability.' }); });
    return () => { active = false; };
  }, [key, serviceId, month, option]);
  return <Paper component="section" id="availability" aria-label="Availability calendar" sx={{ p: { xs: 2, md: 3 }, ...cardSx, containerType: 'inline-size' }}>
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, alignItems: 'start', '@container (min-width: 600px)': { gridTemplateColumns: 'minmax(180px, .7fr) minmax(0, 1fr)', gap: 3 } }}>
      <Stack spacing={{ xs: 1, md: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Typography component="h2" variant="h6" fontWeight={700}>Availability</Typography>
          <Typography variant="caption" sx={{ textAlign: 'right', fontSize: 10 }}><Box component="span" sx={{ color: 'success.main', fontWeight: 700 }}>● No bookings</Box> · <Box component="span" sx={{ color: 'error.main', fontWeight: 700 }}>● Has bookings</Box></Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ display: 'none', '@container (min-width: 600px)': { display: 'block' } }}>Select a date to see booked times. Customer and event details stay private.</Typography>
        {options.length > 0 && <TextField select label="Booking option" size="small" SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }} value={option} onChange={event => setOption(event.target.value)} fullWidth>
          <MenuItem value="">All booking options</MenuItem>
          {options.map(item => <MenuItem key={item.id} value={String(item.id)} sx={{ whiteSpace: 'normal' }}>{item.name}</MenuItem>)}
        </TextField>}
        {options.length > 0 && !option && <Typography variant="caption" color="text.secondary">Bookings may affect only some spaces. Choose an option to see its schedule.</Typography>}
        {selectedDay && <Box sx={{ display: 'none', '@container (min-width: 600px)': { display: 'block' } }}><DayDetails day={selectedDay} timezone={current.data.timezone} /></Box>}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'none', '@container (min-width: 600px)': { display: 'block' } }}>Unlisted times are not confirmed availability. Ask the vendor about your preferred hours.</Typography>
      </Stack>
      <Box sx={{ width: '100%', maxWidth: 560, justifySelf: 'center', minWidth: 0, '@container (min-width: 600px)': { justifySelf: 'end' } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Button aria-label="Previous availability month" onClick={() => setMonth(value => shiftMonth(value, -1))} sx={{ minWidth: 40 }}>‹</Button>
          <Typography component="h3" variant="body2" fontWeight={700} aria-live="polite">{monthLabel(month)}</Typography>
          <Button aria-label="Next availability month" onClick={() => setMonth(value => shiftMonth(value, 1))} sx={{ minWidth: 40 }}>›</Button>
        </Stack>
        {!current ? <Stack alignItems="center" sx={{ py: 5 }}><CircularProgress aria-label="Loading availability" /></Stack> : current.error ? <Alert severity="warning" action={<Button onClick={() => setRetry(value => value + 1)}>Retry</Button>}>{current.error}</Alert> : <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: .5 }}>
          {WEEKDAYS.map(day => <Typography key={day} variant="caption" color="text.secondary" textAlign="center">{day}</Typography>)}
          {calendarCells(current.data).map((day, index) => day ? <Button key={day.date} aria-label={`${day.date}: ${day.status === 'booked' ? 'Has bookings' : 'No bookings'}`} aria-pressed={selectedDate === day.date} onClick={() => setSelectedDate(day.date)} sx={{ p: .5, minWidth: 0, minHeight: 56, display: 'flex', flexDirection: 'column', borderRadius: 1, border: '1px solid', borderColor: selectedDate === day.date ? 'primary.main' : 'divider', bgcolor: selectedDate === day.date ? 'action.selected' : 'action.hover', color: 'text.primary', textTransform: 'none' }}>
            <Typography sx={{ fontSize: 12, fontWeight: 600, lineHeight: 1.4 }}>{Number(day.date.slice(-2))}</Typography>
            <Typography sx={{ fontSize: 9, lineHeight: 1.2, color: day.status === 'booked' ? 'error.main' : 'success.main' }}>{day.status === 'booked' ? 'Has' : 'No'}<br />bookings</Typography>
          </Button> : <Box key={`blank-${index}`} />)}
        </Box>}
        {selectedDay && <Box sx={{ display: 'block', mt: 1.5, '@container (min-width: 600px)': { display: 'none' } }}><DayDetails day={selectedDay} timezone={current.data.timezone} /><Typography variant="caption" color="text.secondary">Unlisted times are not confirmed availability. Ask the vendor about your preferred hours.</Typography></Box>}
      </Box>
    </Box>
  </Paper>;
}

function DayDetails({ day, timezone }) {
  return <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden', bgcolor: 'background.paper' }} aria-live="polite">
    <Stack direction="row" spacing={1.25} alignItems="center" sx={{ px: 1.75, py: 1.5, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: 1.5, flexShrink: 0, bgcolor: theme => alpha(theme.palette.primary.main, .1), color: theme => theme.palette.mode === 'dark' ? theme.palette.primary.light : theme.palette.primary.main }}><CalendarMonthOutlinedIcon sx={{ fontSize: 20 }} /></Box>
      <Box sx={{ minWidth: 0 }}><Typography component="h3" variant="subtitle2" fontWeight={700}>{calendarDayLabel(day.date)}</Typography><Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>Times in {timezone.replaceAll('_', ' ')}</Typography></Box>
    </Stack>
    {day.booked_ranges?.length ? <Stack spacing={1} sx={{ p: 1.25, maxHeight: 220, overflowY: 'auto' }}>{day.booked_ranges.map(range => <Box key={bookedRangeKey(range)} sx={{ px: 1.25, py: 1.25, borderRadius: 1.5, border: '1px solid', borderColor: theme => alpha(theme.palette.error.main, .2), borderLeft: '3px solid', borderLeftColor: theme => alpha(theme.palette.error.main, .65), bgcolor: theme => alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? .07 : .025) }}>
      <Stack direction="row" gap={1} justifyContent="space-between" alignItems="flex-start">
        <Typography variant="body2" fontWeight={700} sx={{ minWidth: 0, overflowWrap: 'anywhere', lineHeight: 1.5 }}>{bookedSpacesLabel(range)}</Typography>
        <Chip label="Booked" size="small" color="error" variant="outlined" sx={{ flexShrink: 0, height: 22, bgcolor: theme => alpha(theme.palette.error.main, .08), fontSize: 10, fontWeight: 700, '& .MuiChip-label': { px: .85 } }} />
      </Stack>
      <Stack direction="row" spacing={.75} alignItems="flex-start" sx={{ mt: .75, color: 'text.secondary' }}><ScheduleOutlinedIcon sx={{ fontSize: 16, mt: .25, flexShrink: 0 }} /><Typography variant="body2" sx={{ overflowWrap: 'anywhere', lineHeight: 1.5 }}>{bookedRangeLabel(range, timezone, day.date)}</Typography></Stack>
    </Box>)}</Stack> : <Box sx={{ p: 1.75 }}><Typography variant="body2" color="text.secondary">{day.status === 'booked' ? 'Has bookings. Contact the vendor for time details.' : 'No bookings recorded for this date.'}</Typography></Box>}
  </Box>;
}
