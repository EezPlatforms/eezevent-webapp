"use client";
import { vendorProfilePath } from "../lib/vendorProfilePath";
import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import { fetchClientEvents, sendVendorInquiry, fetchVenueOptionAvailability } from "../lib/api";
import { useAuth } from "../lib/auth";
import RequestedVenueSelection from "./RequestedVenueSelection";
import { RouterLink, useNavigate } from "../lib/navigation";

export default function VendorInquiry({ serviceSlug, serviceId, serviceName, returnTo, initialOpen = false, initialEvent = "", open: controlledOpen, onOpenChange, showTrigger = true, bookingOptions = [], venueSpaces = [], bookingOptionId = "", onBookingOptionChange }) {
  const { auth, authReady, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [internalOpen, setInternalOpen] = useState(initialOpen);
  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(initialEvent);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sentInquiry, setSentInquiry] = useState(null);
  const [guestCount, setGuestCount] = useState("");
  const selectedOption = bookingOptions.find(option => String(option.id) === String(bookingOptionId));
  const selectedEvent = events.find(event => String(event.event_id) === String(eventId));
  const requestedSelection = selectedOption ? { option_name: selectedOption.name, capacity: selectedOption.capacity, requested_guest_count: guestCount || selectedEvent?.number_of_guests || 0, spaces: venueSpaces.filter(space => selectedOption.space_ids.includes(space.id)) } : null;
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const isHost = isAuthenticated && auth?.userType === "client";
  const params = new URLSearchParams({ inquiry: "1" });
  if (returnTo) params.set("returnTo", returnTo);
  if (bookingOptionId) params.set("bookingOption", String(bookingOptionId));
  const profilePath = `${vendorProfilePath({ slug: serviceSlug, service_id: serviceId })}?${params}`;
  const loginPath = `/login?account=client&next=${encodeURIComponent(profilePath)}`;
  const signupPath = `/register?next=${encodeURIComponent(profilePath)}`;
  const createEventPath = `/events/new?returnTo=${encodeURIComponent(profilePath)}`;
  const draftKey = `eezevent-inquiry-draft-${serviceId}`;

  useEffect(() => {
    if (!open || !isHost || !authReady) return;
    let active = true;
    setLoading(true); setError("");
    let savedDraft = null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey));
      if (saved?.user === auth.userEmail) {
        savedDraft = saved; setMessage(saved.message || "");
      }
    } catch { /* Draft restoration is optional. */ }
    fetchClientEvents().then(data => {
      if (!active) return;
      setEvents(data);
      const chosenId = data.some(event => String(event.event_id) === String(eventId)) ? eventId : data.length === 1 ? String(data[0].event_id) : "";
      setEventId(chosenId);
      const chosenEvent = data.find(event => String(event.event_id) === String(chosenId));
      setGuestCount(savedDraft?.eventId === chosenId ? savedDraft.guestCount || chosenEvent?.number_of_guests || "" : chosenEvent?.number_of_guests || "");
    }).catch(err => { if (active) setError(err.message || "Unable to load your events."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, isHost, authReady, auth?.token, draftKey, retry]);

  const [availability, setAvailability] = useState(null);
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const availabilityKey = open && isHost && eventId && (bookingOptions.length || bookingOptionId) ? `${serviceId}:${eventId}` : '';
  const checkingAvailability = !!availabilityKey && availability?.key !== availabilityKey;
  const availabilityError = availability?.key === availabilityKey ? availability.error : '';
  const optionAvailable = id => availability?.key === availabilityKey && availability.options?.some(item => String(item.id) === String(id) && item.available === true);
  const selectedUnavailable = !!availabilityKey && !checkingAvailability && !!bookingOptionId && !optionAvailable(bookingOptionId);
  useEffect(() => {
    let active = true;
    setAvailability(null);
    if (!availabilityKey) return undefined;
    fetchVenueOptionAvailability(serviceId, eventId).then(data => {
      if (active) setAvailability({ key: availabilityKey, options: data.booking_options });
    }).catch(err => { if (active) setAvailability({ key: availabilityKey, error: err.message || 'Unable to check availability.' }); });
    return () => { active = false; };
  }, [availabilityKey, availabilityRetry, serviceId, eventId]);

  const rememberDraft = () => {
    try { sessionStorage.setItem(draftKey, JSON.stringify({ user: auth?.userEmail, message, eventId, bookingOptionId, guestCount })); } catch { /* Continue without a draft if storage is disabled. */ }
  };
  const send = async event => {
    event.preventDefault();
    if (!authReady || !isHost || sending || sent || checkingAvailability || availabilityError || selectedUnavailable) return;
    if (!events.some(item => String(item.event_id) === String(eventId))) { setError("Choose an event before sending your inquiry."); return; }
    if (bookingOptionId && !selectedOption) { setError("This booking option is no longer offered. Choose another option or ask the vendor for guidance."); return; }
    if (selectedOption && Number(guestCount) > selectedOption.capacity) { setError("The guest count exceeds this booking option’s capacity."); return; }
    setSending(true); setError("");
    try {
      const inquiry = await sendVendorInquiry({ serviceSlug, serviceId, eventId, message, bookingOptionId, guestCount });
      setSentInquiry(inquiry);
      setSent(true);
      try { sessionStorage.removeItem(draftKey); } catch { /* No saved draft to clear. */ }
    } catch (err) { setError(err.message || "Unable to send your inquiry. Please try again."); }
    finally { setSending(false); }
  };
  if (!authReady || (isAuthenticated && !isHost)) return null;

  return <>
    {showTrigger && <Paper component="section" aria-label="Inquire about this vendor" variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: 2.5 }}>
      <Stack direction={{ xs: "column", sm: "row" }} gap={2} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between">
        <Box><Typography component="h2" variant="h6">Interested in this vendor?</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>{isHost ? "Choose an event and send a message about what you need." : "Sign in as a Host to choose or create an event and send an inquiry."}</Typography></Box>
        <Stack spacing={1} sx={{ flexShrink: 0 }}>
          {isAuthenticated ? <Button variant="contained" startIcon={<SendRoundedIcon />} onClick={() => setOpen(true)} disabled={!authReady}>Send an inquiry</Button> : <Button component={RouterLink} to={loginPath} variant="contained" disabled={!authReady}>Log in to inquire</Button>}
          {!isAuthenticated && <Button component={RouterLink} to={signupPath} color="secondary" size="small">Create a Host account</Button>}
        </Stack>
      </Stack>
    </Paper>}
    <Dialog open={open} onClose={() => { if (!sending) setOpen(false); }} fullWidth maxWidth="sm" aria-labelledby="vendor-inquiry-title">
      <DialogTitle id="vendor-inquiry-title" sx={{ pr: 7 }}>{sent ? "Inquiry sent" : `Send an inquiry to ${serviceName || "this vendor"}`}</DialogTitle>
      <IconButton aria-label="Close inquiry" onClick={() => setOpen(false)} disabled={sending} sx={{ position: "absolute", right: 12, top: 12 }}><CloseRoundedIcon /></IconButton>
      {!authReady || loading ? <DialogContent><Stack alignItems="center" sx={{ py: 4 }}><CircularProgress /></Stack></DialogContent> : !isHost ? <>
        <DialogContent><Stack spacing={2}><RequestedVenueSelection selection={requestedSelection} /><Typography color="text.secondary">{isAuthenticated ? "Inquiries are sent from Host accounts. Sign out of your Business account, then sign in as a Host to continue." : "Sign in or create a Host account to choose an event and send your inquiry."}</Typography></Stack></DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          {!isAuthenticated && <Button component={RouterLink} to={signupPath}>Create an account</Button>}
          {isAuthenticated ? <Button variant="contained" onClick={async () => { await logout(); navigate(loginPath); }}>Sign out and log in as Host</Button> : <Button component={RouterLink} to={loginPath} variant="contained">Log in</Button>}
        </DialogActions>
      </> : sent ? <>
        <DialogContent><Stack spacing={2}><Alert severity="success">Your inquiry was sent to {serviceName || "the vendor"} for {events.find(event => String(event.event_id) === String(eventId))?.name || "your event"}.</Alert><RequestedVenueSelection selection={sentInquiry?.venue_selection} /></Stack></DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}><Button onClick={() => setOpen(false)} variant="contained">Done</Button></DialogActions>
      </> : <Box component="form" sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }} onSubmit={send}>
        <DialogContent><Stack spacing={2.5}>
          {error && <Alert severity="error" action={!events.length ? <Button color="inherit" onClick={() => setRetry(value => value + 1)}>Retry</Button> : undefined}>{error}</Alert>}
          {!events.length ? <>
            {!error && <Typography color="text.secondary">Create an event first so the vendor receives the details they need to respond.</Typography>}
            <Button component={RouterLink} to={createEventPath} onClick={rememberDraft} variant="contained">Create an event</Button>
          </> : <>
            <TextField select label="Your event" value={eventId} onChange={event => { setEventId(event.target.value); setGuestCount(events.find(item => String(item.event_id) === String(event.target.value))?.number_of_guests || ""); }} fullWidth required disabled={sending}>
              {events.map(event => <MenuItem key={event.event_id} value={String(event.event_id)}>{event.name || `Event ${event.event_id}`}</MenuItem>)}
            </TextField>
            <Button component={RouterLink} to={createEventPath} onClick={rememberDraft} color="secondary" sx={{ alignSelf: "flex-start", px: 0 }} disabled={sending}>Create a new event instead</Button>
          </>}
          {checkingAvailability && <Typography role="status" variant="body2">Checking space availability…</Typography>}
          {availabilityError && <Alert severity="error" action={<Button color="inherit" onClick={() => setAvailabilityRetry(value => value + 1)}>Retry</Button>}>Unable to check space availability. {availabilityError}</Alert>}
          {selectedUnavailable && !availabilityError && <Alert severity="warning">Your selected option is unavailable for this event. Choose another option or ask the vendor to help you choose.</Alert>}
          {(bookingOptions.length > 0 || bookingOptionId) && <>
            <TextField select fullWidth label="Booking option" value={String(bookingOptionId || "")} disabled={sending || checkingAvailability || !!availabilityError || !eventId} onChange={event => onBookingOptionChange?.(event.target.value)} helperText="Choose an arrangement, or ask the vendor to help you decide.">
              <MenuItem value="">Not sure yet — help me choose</MenuItem>
              {bookingOptionId && !selectedOption && <MenuItem value={String(bookingOptionId)} disabled>Previously selected option is no longer offered</MenuItem>}
              {bookingOptions.map(option => <MenuItem key={option.id} value={String(option.id)} disabled={!optionAvailable(option.id)} sx={{ whiteSpace: "normal" }}>{option.name} · Up to {option.capacity} guests{!optionAvailable(option.id) ? " · Unavailable" : ""}</MenuItem>)}
            </TextField>
            {selectedOption && <>
              <TextField required type="number" fullWidth label="Guests for this arrangement" value={guestCount} disabled={sending} inputProps={{ min: 1, max: selectedOption.capacity, step: 1 }} onChange={event => setGuestCount(event.target.value)} helperText="Starts with your event’s guest count. Adjust it for this request if needed." />
              <RequestedVenueSelection selection={requestedSelection} />
              <Typography variant="body2" color="text.secondary">The vendor will confirm availability and provide a quote.</Typography>
            </>}
          </>}
          <TextField label="Your message" placeholder="Tell the vendor what you’re looking for…" multiline minRows={4} value={message} onChange={event => setMessage(event.target.value)} disabled={sending} inputProps={{ maxLength: 2000 }} helperText="Include any questions about packages, availability, or pricing." fullWidth />
        </Stack></DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}><Button onClick={() => setOpen(false)} disabled={sending} color="secondary">Cancel</Button><Button type="submit" variant="contained" startIcon={<SendRoundedIcon />} disabled={sending || checkingAvailability || !!availabilityError || selectedUnavailable || !eventId || !events.length}>{sending ? "Sending…" : "Send inquiry"}</Button></DialogActions>
      </Box>}
    </Dialog>
  </>;
}
