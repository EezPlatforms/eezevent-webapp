"use client";
import { useProfileVisit } from "../components/AnalyticsExposure";
import VendorProfileLogo from "../components/VendorProfileLogo";
import PublicAvailabilityCalendar from "../components/PublicAvailabilityCalendar";
import PublicVenueSpaces from "../components/PublicVenueSpaces";
import { publicVenueInventory } from "../lib/venueSpaces";
import { vendorProfilePath } from "../lib/vendorProfilePath";
import { useAuth } from "../lib/auth";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import VendorInquiry from "../components/VendorInquiry";
import { RouterLink } from "../lib/navigation";
import { buildProfileImages, profileImageTitle } from "../lib/vendorProfileImages";
import { formatContactPhone } from "../lib/contactPhone";
import { vendorSocialLinks } from "../lib/vendorSocialLinks";
import InstagramIcon from "@mui/icons-material/Instagram";
import FacebookIcon from "@mui/icons-material/Facebook";
import XIcon from "@mui/icons-material/X";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import { formatPrice } from "../lib/formatPrice";
import { useEffect, useState } from "react";


import { Alert, Avatar, Box, Breadcrumbs, Button, ButtonBase, Chip, CircularProgress, GlobalStyles, IconButton, Link, Tooltip, Paper, Rating, Stack, Typography } from "@mui/material";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import VendorMediaCarousel from "../components/VendorMediaCarousel";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { fetchPublicServiceProfile, fetchServiceImages, fetchServiceCatalogItems, fetchVendorReviews } from "../lib/api";

export default function VendorProfilePageV2({serviceId,initialProfile,returnTo = null, initialInquiry = false, initialInquiryEvent = "", initialBookingOption = ""}) {
  const { auth, isAuthenticated, authReady } = useAuth();
  const [inquiryOpen, setInquiryOpen] = useState(initialInquiry);
  const [selectedOptionId, setSelectedOptionId] = useState(initialBookingOption);
  useEffect(() => { setSelectedOptionId(initialBookingOption); }, [serviceId, initialBookingOption]);
  const inquiryParams = new URLSearchParams({ inquiry: "1" });
  if (returnTo) inquiryParams.set("returnTo", returnTo);
  if (selectedOptionId) inquiryParams.set("bookingOption", String(selectedOptionId));
  const inquiryPath = `${vendorProfilePath(initialProfile?.service || { service_id: serviceId })}?${inquiryParams}`;
  const [profile, setProfile] = useState(initialProfile || null);
  useProfileVisit(authReady && auth?.userType !== 'vendor' ? profile?.service?.service_id : null);
  const isDraft = profile?.service?.is_draft === true || profile?.service?.status === 'inactive';
  const canInquire = !isDraft && profile?.service?.can_receive_inquiries === true && authReady && (!isAuthenticated || auth?.userType === "client");
  const inquiriesUnavailable = !isDraft && profile?.service?.can_receive_inquiries === false && authReady && (!isAuthenticated || auth?.userType === "client");
  const [portfolioImages, setPortfolioImages] = useState([]);
  const images = buildProfileImages(profile?.service, portfolioImages);
  const [catalog, setCatalog] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(initialProfile?.service?.review_count || 0);
  const [average, setAverage] = useState(initialProfile?.service?.average_rating ?? null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(!initialProfile);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [viewer, setViewer] = useState(null);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState('about');
  // Keep server HTML and the first client render identical during hydration.
  const [browserShareUrl, setBrowserShareUrl] = useState(null);
  const shareUrl = browserShareUrl?.serviceId === serviceId
    ? browserShareUrl.url
    : `https://eezevent.com${vendorProfilePath(initialProfile?.service || { service_id: serviceId })}`;

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("returnTo");
    url.searchParams.delete("inquiry");
    url.searchParams.delete("inquiryEvent");
    url.searchParams.delete("bookingOption");
    url.searchParams.delete("profileVersion");
    setBrowserShareUrl({ serviceId, url: url.href });
  }, [serviceId]);
  const validId = /^\d+$/.test(serviceId || "");

  useEffect(() => {
    let active = true;
    setLoading(!initialProfile);
    setError("");
    setProfile(initialProfile || null);
    setPortfolioImages([]);
    setReviews([]);
    setCatalog([]);
    setReviewCount(initialProfile?.service?.review_count || 0);
    setAverage(initialProfile?.service?.average_rating ?? null);
    setReviewError("");
    setViewer(null);
    setOffset(0);
    if (!validId) { setError("Invalid vendor profile link."); setLoading(false); return; }
    Promise.all([
      initialProfile ? Promise.resolve(initialProfile) : fetchPublicServiceProfile(serviceId),
      fetchServiceImages(serviceId),
      fetchServiceCatalogItems(serviceId),
    ]).then(([p, i, c]) => {
      if (!active) return;
      if (!p?.service) throw new Error("Vendor profile not found.");
      setProfile(p);
      setPortfolioImages(i);
      setCatalog(c);
    }).catch(e => { if (active) setError(e.message || "Unable to load profile."); })
      .finally(() => { if (active) setLoading(false); });
    fetchVendorReviews(serviceId).then(data => {
      if (!active) return;
      setReviews(data.reviews);
      setReviewCount(data.reviewCount);
      setAverage(data.averageRating);
      setOffset(data.reviews.length);
    }).catch(e => { if (active) setReviewError(e.message); });
    return () => { active = false; };
  }, [serviceId, validId, initialProfile]);

  const loadMore = async () => {
    setMoreLoading(true);
    setReviewError("");
    try {
      const data = await fetchVendorReviews(serviceId, { limit: 5, offset });
      setReviews(current => [...current, ...data.reviews.filter(r => !current.some(existing => existing.id === r.id))]);
      setOffset(current => current + data.reviews.length);
      setReviewCount(data.reviewCount);
      setAverage(data.averageRating);
    } catch (e) { setReviewError(e.message); }
    finally { setMoreLoading(false); }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); }
    catch { setCopied(false); }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: profile?.service?.name || "EezEvent vendor", url: shareUrl }); }
      catch (e) { if (e.name !== "AbortError") await copyLink(); }
    } else await copyLink();
  };
  const service = profile?.service || {};
  const venueInventory = publicVenueInventory(profile);
  const business = profile?.business || {};
  const businessAddress = [business.street, business.city, business.state, business.zip].filter(Boolean).join(", ");
  const socialLinks = vendorSocialLinks(service);
  const socialIcons = { instagram: InstagramIcon, facebook: FacebookIcon, twitter: XIcon, linkedin: LinkedInIcon };
  const hasBusinessContact = socialLinks.length > 0 || Boolean(business.business_name || business.contact_name || business.phone || business.email || businessAddress);
  const location = [service.service_city || business.city, service.service_state || business.state].filter(Boolean).join(", ");
  const isVenue = service.type === 'VENUE_RENTALS';
  const capacities = [service.capacity, ...(venueInventory.options.length ? venueInventory.options : venueInventory.spaces).map(item => item.capacity)].map(Number).filter(value => value > 0);
  const maxGuests = capacities.length ? Math.max(...capacities) : null;
  const venueAddress = [service.service_street || business.street, service.service_city || business.city, service.service_state || business.state, service.service_zip || business.zip].filter(Boolean).join(', ');
  const directionsUrl = /^https?:\/\//i.test(service.google_map_link || '') ? service.google_map_link : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venueAddress || location)}`;
  const selectedOption = venueInventory.options.find(option => String(option.id) === String(selectedOptionId));
  const card = { p: { xs: 2, md: 2.5 }, border: "var(--eez-border-5)", background: "var(--eez-surface-16)", borderRadius: 2.5, boxShadow: "none" };
  const sectionTitle = { fontSize: { xs: 20, md: 22 }, fontWeight: 700, letterSpacing: "-0.02em", mb: 2 };
  const viewerItems = viewer?.kind === "catalog"
    ? catalog.map((item, index) => ({ ...item, title: item.title?.trim() || `Service package ${index + 1}`, package: true }))
    : images.map((image, index) => ({ ...image, title: profileImageTitle(image, index) }));
  const imageButton = { display: "block", width: "100%", textAlign: "left", "&:focus-visible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: -3 }, "&:hover img": { opacity: .85 } };
  const priceText = formatPrice(service.price) || "Contact for pricing";
  const isPriceRange = /^\$?[\d,.]+\s*[-–—]\s*\$?[\d,.]+$/.test(String(service.price ?? "").trim());
  const priceLabel = isPriceRange ? "Price range" : /^(?:\$?[\d,.]+)(?:\s*[-–]\s*\$?[\d,.]+)?$/.test(String(service.price ?? "").trim()) ? "Starting price" : "Pricing";
  const hasRating = reviewCount > 0 && average != null;

  const quoteCard = (
<Paper sx={{ ...card, borderColor: 'primary.main', border: '1px solid', boxShadow: theme => `0 8px 28px ${theme.palette.mode === 'dark' ? 'rgba(0,0,0,.18)' : 'rgba(24,36,59,.06)'}` }}>
        <Stack spacing={1.5}>
          <Typography component="h2" variant="h6" fontWeight={700}>Request a quote</Typography>
          <Box><Typography variant="caption" color="text.secondary">{priceLabel}</Typography><Typography variant="h6" fontWeight={700}>{priceText}</Typography></Box>
          {selectedOption && <Box sx={{ px: 1.25, py: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}><Typography variant="caption" color="text.secondary">Selected arrangement</Typography><Typography variant="body2" fontWeight={600}>{selectedOption.name}</Typography></Box>}
          {canInquire && <>
            <Typography variant="body2" color="text.secondary">Choose or create an event to send your inquiry.</Typography>
            {isAuthenticated ? <Button fullWidth variant="contained" startIcon={<SendRoundedIcon />} onClick={() => setInquiryOpen(true)}>Request a quote</Button> : <Button fullWidth component={RouterLink} to={`/login?account=client&next=${encodeURIComponent(inquiryPath)}`} variant="contained">Sign in to EezEvent</Button>}
            {!isAuthenticated && <><Typography variant="caption" color="text.secondary">Your inquiry is managed through EezEvent.</Typography><Button component={RouterLink} to={`/register?next=${encodeURIComponent(inquiryPath)}`} size="small">Create an EezEvent account</Button></>}
          </>}
          {!canInquire && <Typography variant="body2" color="text.secondary">{isDraft ? 'This profile is a draft. Inquiries are not available yet.' : isAuthenticated && auth?.userType === 'vendor' ? 'Hosts can request a quote using their EezEvent account.' : 'Contact the business directly for more information.'}</Typography>}
        </Stack>
      </Paper>
  );

  if (loading) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;
  if (error) return <Alert severity="error">{error}</Alert>;
  return <Stack spacing={{ xs: 2, md: 2.5 }} sx={{ minWidth: 0, "& [id]": { scrollMarginTop: isAuthenticated ? 152 : 72 }, "@media print": { "& section": { breakInside: "auto" }, "& button": { breakInside: "avoid" } }, pb: canInquire ? { xs: 12, md: 0 } : 0 }}>

    <GlobalStyles styles={{ "@media print": { ".MuiAppBar-root": { position: "static !important", boxShadow: "none !important" } } }} />
    <Box component="header">
      <Breadcrumbs aria-label="Venue location" separator="›" sx={{ mb: 2, '& .MuiTypography-root, & a': { fontSize: 12, color: 'text.secondary' } }}>
        <Link component={RouterLink} to={returnTo || '/search-vendors'} underline="hover">Explore vendors</Link>
        {(service.service_state || business.state) && <Typography>{service.service_state || business.state}</Typography>}
        {(service.service_city || business.city) && <Typography>{service.service_city || business.city}</Typography>}
        <Typography sx={{ overflowWrap: 'anywhere' }}>{service.name}</Typography>
      </Breadcrumbs>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'flex-start' }} gap={2}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" alignItems="center" gap={1.25} sx={{ mb: 1 }}>
            <VendorProfileLogo size={48} src={service.logo_url || business.logo_url} name={service.name || business.business_name} />
            <Typography component="h1" sx={{ fontSize: { xs: 28, md: 34 }, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-.03em', overflowWrap: 'anywhere' }}>{service.name}</Typography>
          </Stack>
          <Stack direction="row" columnGap={1.5} rowGap={.75} flexWrap="wrap" alignItems="center">
            {location && <Stack direction="row" gap={.5} alignItems="center" sx={{ color: 'text.secondary' }}><LocationOnOutlinedIcon sx={{ fontSize: 17 }} /><Typography variant="body2">{location}</Typography></Stack>}
            {(venueAddress || location) && <Link href={directionsUrl} target="_blank" rel="noopener noreferrer" variant="body2" underline="hover">Map &amp; directions</Link>}
            <Link href="#reviews" variant="body2" underline="hover" color={hasRating ? 'success.main' : 'text.secondary'}>{hasRating ? `★ ${Number(average).toFixed(1)} (${reviewCount} reviews)` : 'No reviews yet'}</Link>
          </Stack>
        </Box>
        <Stack spacing={.5} sx={{ flexShrink: 0 }}>
          <Stack direction="row" gap={1} alignItems="center"><Button size="small" variant="outlined" color="secondary" startIcon={<ShareRoundedIcon />} onClick={share}>Share profile</Button><Tooltip title="Share on WhatsApp"><IconButton component="a" href={`https://wa.me/?text=${encodeURIComponent(`Check out ${service.name} on EezEvent: ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" size="small" sx={{ color: 'text.secondary' }}><WhatsAppIcon fontSize="small" /></IconButton></Tooltip></Stack>
          {copied && <Typography variant="caption" color="text.secondary" role="status">Link copied</Typography>}
        </Stack>
      </Stack>
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>
        <Chip size="small" variant="outlined" label={service.type_name || service.type || 'Event vendor'} />
        {maxGuests && <Chip size="small" variant="outlined" label={`Up to ${maxGuests} guests`} />}
        {venueInventory.spaces.length > 0 && <Chip size="small" variant="outlined" label={`${venueInventory.spaces.length} venue spaces`} />}
        {isDraft && <Chip size="small" variant="outlined" color="warning" label="Draft preview" />}
      </Stack>
    </Box>
    {images.length > 0 && <Box component="section" aria-label="Vendor portfolio" sx={{ position: "relative", display: "grid", gridTemplateColumns: images.length > 1 ? { xs: "repeat(4, minmax(0, 1fr))", md: images.length === 4 ? "1fr 1fr" : images.length < 5 ? "2fr 1fr" : "2fr 1fr 1fr" } : "1fr", gap: 1.25, borderRadius: 2.5, overflow: "hidden" }}>
      {images.slice(0, 5).map((image, index) => <ButtonBase aria-label={`View ${profileImageTitle(image, index)}`} onClick={() => setViewer({ kind: "portfolio", index })} key={image.id || index} sx={{ ...imageButton, position: "relative", gridColumn: index === 0 ? { xs: "1 / -1", md: images.length > 1 ? "1" : "1 / -1" } : "auto", gridRow: index === 0 ? { md: images.length === 3 || images.length >= 5 ? "span 2" : "auto" } : "auto", minWidth: 0 }}>
        <Box component="img" src={image.url} alt={image.caption || profileImageTitle(image, index)} title={profileImageTitle(image, index)} loading={index === 0 ? "eager" : "lazy"} sx={{ display: "block", width: "100%", height: index === 0 ? { xs: 240, md: images.length === 4 ? 160 : 330 } : { xs: 76, md: images.length > 2 ? 160 : 330 }, objectFit: "cover" }} />

      </ButtonBase>)}
      {images.length > 1 && <Button size="small" variant="contained" startIcon={<PhotoLibraryOutlinedIcon />} onClick={() => setViewer({ kind: "portfolio", index: 0 })} sx={{ position: "absolute", bottom: 12, right: 12, zIndex: 1, bgcolor: "background.paper", backgroundImage: "none", color: "text.primary", border: "1px solid", borderColor: "divider", boxShadow: 2, "&:hover": { bgcolor: "background.paper", backgroundImage: "none", boxShadow: 4 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main" } }}>View all {images.length} photos</Button>}
    </Box>}
    {inquiriesUnavailable && <Alert severity="info">
      <Typography fontWeight={700}>In-app inquiries unavailable</Typography>
      <Typography variant="body2">This vendor does not currently have an active EezEvent subscription, so they can’t receive inquiries in the app.</Typography>
      {(business.phone || business.email) && <Typography variant="body2" sx={{ mt: .5 }}>You can use their listed contact details to reach them directly.</Typography>}
    </Alert>}
    {isDraft && <Alert severity="info">Draft preview — this service is not currently active or accepting inquiries.</Alert>}
    {canInquire && <VendorInquiry key={`${serviceId}-${auth?.userEmail || 'guest'}`} showTrigger={false} serviceSlug={service.slug} serviceId={serviceId} serviceName={service.name} returnTo={returnTo} open={inquiryOpen} onOpenChange={setInquiryOpen} initialEvent={initialInquiryEvent} bookingOptions={venueInventory.options} venueSpaces={venueInventory.spaces} bookingOptionId={selectedOptionId} onBookingOptionChange={setSelectedOptionId} />}
    {canInquire && <Box sx={{ display: { xs: "block", md: "none" }, "@media print": { display: "none" }, position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 1100, bgcolor: "background.paper", p: 2, pb: "calc(16px + env(safe-area-inset-bottom, 0px))", boxShadow: 4 }}>{isAuthenticated ? <Button fullWidth variant="contained" onClick={() => setInquiryOpen(true)}>Request a quote</Button> : <Button fullWidth component={RouterLink} to={`/login?account=client&next=${encodeURIComponent(inquiryPath)}`} variant="contained">Sign in to EezEvent</Button>}</Box>}
    <Box component="nav" aria-label="Profile sections" sx={{ position: 'sticky', top: isAuthenticated ? 84 : 0, zIndex: 10, bgcolor: 'background.paper', display: 'flex', gap: { xs: 2.5, md: 3 }, borderBottom: '1px solid', borderColor: 'divider', overflowX: 'auto', pt: .5 }}>
      {[["about", "Overview"], ...(venueInventory.spaces.length ? [["spaces", "Spaces"]] : []), ...(service.show_availability === true && service.can_receive_inquiries === true && !isDraft ? [["availability", "Availability"]] : []), ...(venueInventory.options.length ? [["booking-options", "Booking options"]] : []), ...(catalog.length ? [["services", "Packages"]] : []), ["reviews", "Reviews"], ...(hasBusinessContact ? [["contact", "Contact"]] : [])].map(([id, label]) => <Button key={id} component="a" href={`#${id}`} onClick={() => setActiveSection(id)} aria-current={activeSection === id ? 'location' : undefined} sx={{ color: activeSection === id ? 'primary.main' : 'text.secondary', borderRadius: 0, px: .25, py: 1.25, flexShrink: 0, borderBottom: '2px solid', borderColor: activeSection === id ? 'primary.main' : 'transparent', fontWeight: activeSection === id ? 700 : 500 }}>{label}</Button>)}
    </Box>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 300px', lg: 'minmax(0, 1fr) 320px' }, gap: 3, alignItems: 'start' }}>
    <Stack useFlexGap spacing={3} sx={{ minWidth: 0 }}>
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>{quoteCard}</Box>
      <Paper component="section" id="about" sx={card}>
        <Typography component="h2" sx={sectionTitle}>{isVenue ? 'About the venue' : 'About this service'}</Typography>
        <Typography color="text.secondary" sx={{ lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{service.description || 'The vendor hasn’t added a description yet.'}</Typography>
        {service.specialties?.length > 0 && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 2 }}>{service.specialties.map(item => <Chip key={item.id} label={item.name} size="small" variant="outlined" />)}</Stack>}
      </Paper>
      <PublicVenueSpaces section="spaces" compact spaces={venueInventory.spaces} options={venueInventory.options} cardSx={card} titleSx={sectionTitle} />
      <PublicAvailabilityCalendar service={service} cardSx={card} />
      <PublicVenueSpaces section="options" compact spaces={venueInventory.spaces} options={venueInventory.options} cardSx={card} titleSx={sectionTitle} selectedOptionId={selectedOptionId} onSelectOption={canInquire ? id => { setSelectedOptionId(String(id)); setInquiryOpen(true); } : undefined} />
    {catalog.length > 0 && <Paper component="section" id="services" sx={card}><Typography component="h2" sx={sectionTitle}>Packages</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
        {catalog.map((item, index) => <Paper key={item.id || index} sx={{ backgroundColor: "var(--eez-surface-17)", border: "var(--eez-border-7)", boxShadow: "none", borderRadius: 2, overflow: "hidden", breakInside: "avoid" }}>
          <ButtonBase onClick={() => setViewer({ kind: "catalog", index })} aria-label={`View ${item.title?.trim() || `service package ${index + 1}`}`} sx={{ ...imageButton, height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start", cursor: "pointer", "&:hover": { backgroundColor: "action.hover" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "primary.main", outlineOffset: -3 } }}>
            {item.url && <Box sx={{ position: "relative", width: "100%" }}>
              <Box component="img" src={item.url} alt={item.title?.trim() || `Service package ${index + 1}`} title={item.title?.trim() || `Service package ${index + 1}`} loading="lazy" sx={{ display: "block", width: "100%", height: 190, objectFit: "cover" }} />
              {formatPrice(item.price) && <Typography component="span" sx={{ position: "absolute", bottom: 12, right: 12, maxWidth: "calc(100% - 24px)", px: 1.5, py: .75, borderRadius: 1.5, bgcolor: "background.paper", color: "text.primary", boxShadow: 2, typography: "body2", fontWeight: 700, overflowWrap: "anywhere", textAlign: "right", pointerEvents: "none" }}>{formatPrice(item.price)}</Typography>}
            </Box>}
            <Stack spacing={1} sx={{ p: 2, flex: 1, overflowWrap: "anywhere" }}>
              <Typography component="h3" sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>{item.title?.trim() || `Service package ${index + 1}`}</Typography>
              {(!item.url || !formatPrice(item.price)) && <Typography sx={{ fontWeight: 700, color: "var(--eez-ink-3)" }}>{formatPrice(item.price) || "Contact vendor for pricing"}</Typography>}
              {item.notes?.trim() && <Typography color="text.secondary" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{item.notes.trim()}</Typography>}
            </Stack>
          </ButtonBase>
        </Paper>)}
      </Box>
    </Paper>}
    <Paper component="section" id="reviews" sx={card}><Typography component="h2" sx={sectionTitle}>Customer reviews</Typography>
      {reviewCount > 0 && average != null && <Stack direction="row" alignItems="center" gap={2} sx={{ mb: 3 }}><Typography variant="h3" fontWeight={700}>{Number(average).toFixed(1)}</Typography><Box><Rating value={Number(average)} precision={0.1} readOnly /><Typography color="text.secondary" variant="body2">{reviewCount} reviews</Typography></Box></Stack>}
      {reviewError && <Alert severity="warning" sx={{ mb: 2 }}>{reviewError}</Alert>}
      {!reviews.length && !reviewError && <Typography color="text.secondary">No reviews yet.</Typography>}
      <Box sx={{ columnCount: { xs: 1, md: 2 }, columnGap: 2, "@media print": { columnCount: 2 } }}>
        {reviews.map(review => <Box key={review.id} sx={{ display: "inline-block", verticalAlign: "top", width: "100%", boxSizing: "border-box", mb: 1.5, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2, breakInside: "avoid" }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={.5}>
            <Typography variant="body2" fontWeight={700} sx={{ overflowWrap: "anywhere", minWidth: 0 }}>{review.authorName || "EezEvent customer"}</Typography>
            <Rating value={Number(review.rating) || 0} readOnly size="small" />
          </Stack>
          {review.comment?.trim() && <Typography variant="body2" sx={{ mt: .75, lineHeight: 1.55, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{review.comment}</Typography>}
          {review.vendorResponse && <Box sx={{ mt: 1, px: 1.25, py: .75, borderLeft: "2px solid", borderColor: "primary.main", backgroundColor: "var(--eez-surface-7)" }}>
            <Typography variant="caption" component="div" fontWeight={700}>Vendor response</Typography><Typography variant="body2" sx={{ lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{review.vendorResponse}</Typography>
          </Box>}
        </Box>)}
      </Box>
      {offset < reviewCount && <Button sx={{ mt: 2 }} onClick={loadMore} disabled={moreLoading}>{moreLoading ? "Loading..." : "Load more reviews"}</Button>}
    </Paper>
    </Stack>
    <Stack component="aside" aria-label="Inquiries and vendor contact" useFlexGap spacing={2} sx={{ minWidth: 0, position: { md: 'sticky' }, top: isAuthenticated ? 156 : 72, '@media print': { position: 'static' } }}>
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>{quoteCard}</Box>
    {hasBusinessContact && <Paper component="section" id="contact" aria-labelledby="business-information-title" sx={{ ...card, p: { xs: 2, md: 2.5 }, "@media print": { breakInside: "avoid" } }}>
      <Typography component="h2" id="business-information-title" sx={{ ...sectionTitle, fontSize: 18, mb: 1.5 }}>Business &amp; contact</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "minmax(0, 1fr)" }, columnGap: 3, rowGap: 1.5, overflowWrap: "anywhere", "& .MuiLink-root": { typography: "body2", py: .25, color: "var(--eez-ink-3)", "&:hover": { color: "var(--eez-ink-4)" } } }}>
        {(business.contact_name || business.business_name) && <Stack direction="row" spacing={1} alignItems="flex-start">
          <Avatar variant={business.logo_url || service.logo_url ? "rounded" : "circular"} src={business.logo_url || service.logo_url || undefined} alt={`${business.business_name || service.name} logo`} imgProps={{ style: { objectFit: "contain" } }} sx={{ width: 48, height: 48, border: business.logo_url || service.logo_url ? "2px solid" : "none", borderColor: "common.white", bgcolor: business.logo_url || service.logo_url ? "background.paper" : "primary.main" }}>{(business.business_name || business.contact_name || "B").slice(0, 1).toUpperCase()}</Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700}>{business.business_name || business.contact_name}</Typography>
            {business.contact_name && business.business_name && business.contact_name !== business.business_name && <Typography variant="body2" color="text.secondary">{business.contact_name}</Typography>}
          </Box>
        </Stack>}
        {business.phone && <Stack direction="row" spacing={1} alignItems="flex-start">
          <PhoneOutlinedIcon fontSize="small" sx={{ color: "text.secondary", mt: .25 }} />
          <Box sx={{ minWidth: 0 }}><Link aria-label={`Call ${business.phone}`} href={`tel:${business.phone.replace(/[^+\d]/g, "")}`} underline="hover" sx={{ display: "block" }}>{formatContactPhone(business.phone)}</Link></Box>
        </Stack>}
        {business.email && <Stack direction="row" spacing={1} alignItems="flex-start">
          <EmailOutlinedIcon fontSize="small" sx={{ color: "text.secondary", mt: .25 }} />
          <Box sx={{ minWidth: 0 }}><Link aria-label={`Email ${business.email}`} href={`mailto:${business.email}`} underline="hover" sx={{ display: "block" }}>{business.email}</Link></Box>
        </Stack>}
        {businessAddress && <Stack direction="row" spacing={1} alignItems="flex-start">
          <LocationOnOutlinedIcon fontSize="small" sx={{ color: "text.secondary", mt: .25 }} />
          <Box sx={{ minWidth: 0 }}><Link href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(businessAddress)}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${businessAddress} in Google Maps (opens in a new tab)`} underline="hover" sx={{ display: "block" }}>{businessAddress}</Link></Box>
        </Stack>}
      </Box>
      {socialLinks.length > 0 && <Box sx={{ mt: 2, pt: 2, borderTop: "var(--eez-border-7)" }}>
        <Typography component="h3" variant="subtitle2" sx={{ mb: 1 }}>Social profiles</Typography>
        <Stack direction="row" flexWrap="wrap" gap={1}>
          {socialLinks.map(({ key, label, href }) => {
            const Icon = socialIcons[key];
            const displayLabel = key === "facebook" ? "Facebook" : label;
            return <Button key={key} component="a" href={href} target="_blank" rel="noopener noreferrer" variant="outlined" color="secondary" size="small" startIcon={<Icon fontSize="small" />} aria-label={`${displayLabel} (opens in a new tab)`}>{displayLabel}</Button>;
          })}
        </Stack>
      </Box>}
    </Paper>}


    </Stack>
    </Box>

    <VendorMediaCarousel items={viewerItems} index={viewer?.index ?? -1} label={viewer?.kind === "catalog" ? "Packages" : "Vendor portfolio"} onChange={index => setViewer(current => current ? { ...current, index } : null)} onClose={() => setViewer(null)} />
  </Stack>;
}
