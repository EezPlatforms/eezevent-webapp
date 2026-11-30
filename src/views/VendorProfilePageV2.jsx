"use client";
import { vendorProfilePath } from "../lib/vendorProfilePath";
import { useAuth } from "../lib/auth";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import VendorInquiry from "../components/VendorInquiry";
import { RouterLink } from "../lib/navigation";
import { buildProfileImages, profileImageTitle } from "../lib/vendorProfileImages";
import { formatContactPhone } from "../lib/contactPhone";
import { vendorSocialLinks } from "../lib/vendorSocialLinks";
import InstagramIcon from "@mui/icons-material/Instagram";
import LanguageRoundedIcon from "@mui/icons-material/LanguageRounded";
import XIcon from "@mui/icons-material/X";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import { formatPrice } from "../lib/formatPrice";
import { useEffect, useState } from "react";


import { Alert, Avatar, Box, Button, ButtonBase, Chip, CircularProgress, Divider, Link, Paper, Rating, Stack, Typography } from "@mui/material";
import ShareRoundedIcon from "@mui/icons-material/ShareRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import PhotoLibraryOutlinedIcon from "@mui/icons-material/PhotoLibraryOutlined";
import VendorMediaCarousel from "../components/VendorMediaCarousel";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { fetchPublicServiceProfile, fetchServiceImages, fetchServiceCatalogItems, fetchVendorReviews } from "../lib/api";

export default function VendorProfilePageV2({serviceId,initialProfile,returnTo = null, initialInquiry = false, initialInquiryEvent = ""}) {
  const { auth, isAuthenticated, authReady } = useAuth();
  const [inquiryOpen, setInquiryOpen] = useState(initialInquiry);
  const inquiryParams = new URLSearchParams({ inquiry: "1" });
  if (returnTo) inquiryParams.set("returnTo", returnTo);
  const inquiryPath = `${vendorProfilePath(initialProfile?.service || { service_id: serviceId })}?${inquiryParams}`;
  const [profile, setProfile] = useState(initialProfile || null);
  const isDraft = profile?.service?.is_draft === true || profile?.service?.status === 'inactive';
  const canInquire = !isDraft && profile?.service?.can_receive_inquiries === true && authReady && (!isAuthenticated || auth?.userType === "client");
  const inquiriesUnavailable = !isDraft && profile?.service?.can_receive_inquiries === false && authReady && (!isAuthenticated || auth?.userType === "client");
  const [portfolioImages, setPortfolioImages] = useState([]);
  const images = buildProfileImages(profile?.service, portfolioImages);
  const [catalog, setCatalog] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [average, setAverage] = useState(null);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(!initialProfile);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [viewer, setViewer] = useState(null);
  const [copied, setCopied] = useState(false);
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
    setBrowserShareUrl({ serviceId, url: url.href });
  }, [serviceId]);
  const validId = /^\d+$/.test(serviceId || "");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setProfile(initialProfile || null);
    setPortfolioImages([]);
    setReviews([]);
    setCatalog([]);
    setReviewCount(0);
    setAverage(null);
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
  const business = profile?.business || {};
  const businessAddress = [business.street, business.city, business.state, business.zip].filter(Boolean).join(", ");
  const socialLinks = vendorSocialLinks(service);
  const socialIcons = { instagram: InstagramIcon, facebook: LanguageRoundedIcon, twitter: XIcon, linkedin: LinkedInIcon };
  const hasBusinessContact = socialLinks.length > 0 || Boolean(business.business_name || business.contact_name || business.phone || business.email || businessAddress);
  const location = [service.service_city || business.city, service.service_state || business.state].filter(Boolean).join(", ");
  const card = { p: { xs: 2.5, md: 4 }, border: "var(--eez-border-5)", background: "var(--eez-surface-16)", borderRadius: 3, boxShadow: "none" };
  const sectionTitle = { fontSize: { xs: 23, md: 27 }, letterSpacing: "-0.02em", mb: 2.5 };
  const viewerItems = viewer?.kind === "catalog"
    ? catalog.map((item, index) => ({ ...item, title: item.title?.trim() || `Service package ${index + 1}`, package: true }))
    : images.map((image, index) => ({ ...image, title: profileImageTitle(image, index) }));
  const imageButton = { display: "block", width: "100%", textAlign: "left", "&:focus-visible": { outline: "3px solid #b8c1ff", outlineOffset: -3 }, "&:hover img": { opacity: .85 } };
  const imageTitleStyle = { position: "absolute", bottom: 0, left: 0, right: 0, px: 2, pt: 3, pb: 1.5, color: "common.white", background: "linear-gradient(transparent, rgba(0,0,0,.85))", fontWeight: 600, overflowWrap: "anywhere", pointerEvents: "none" };
  const priceText = formatPrice(service.price) || "Contact for pricing";
  const priceLabel = /^(?:\$?[\d,.]+)(?:\s*[-–]\s*\$?[\d,.]+)?$/.test(String(service.price ?? "").trim()) ? "Starting price" : "Pricing";
  const hasRating = reviewCount > 0 && average != null;

  if (loading) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;
  if (error) return <Alert severity="error">{error}</Alert>;
  return <Stack spacing={{ xs: 2, md: 2.5 }} sx={{ minWidth: 0, pb: canInquire ? { xs: 12, md: 0 } : 0 }}>

    <Box component="header">
      <Stack direction="row" gap={1.5} flexWrap="wrap" alignItems="center" sx={{ mb: 1 }}>
        {returnTo && <Button component={RouterLink} to={returnTo} scroll={false} size="small" startIcon={<ArrowBackRoundedIcon />} sx={{ color: "text.secondary", px: 0, py: .5 }}>Explore vendors</Button>}
        <Chip size="small" label={service.type_name || service.type || "Event vendor"} sx={{ color: "var(--eez-ink-3)", borderColor: "var(--eez-outline-3)", letterSpacing: ".04em", maxWidth: "100%" }} />
        {isDraft && <Chip size="small" variant="outlined" color="warning" label="Draft" />}
      </Stack>
      <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", md: "center" }} gap={1.5}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h1" variant="h4" sx={{ fontSize: { xs: 28, sm: 32, md: 36 }, lineHeight: 1.2, letterSpacing: "-.03em", mb: .75, overflowWrap: "anywhere" }}>{service.name}</Typography>
          <Stack direction="row" columnGap={2} rowGap={.5} flexWrap="wrap" alignItems="center" sx={{ color: "text.secondary" }}>
            {business.business_name && <Stack direction="row" alignItems="center" gap={1}><Avatar sx={{ width: 36, height: 36, bgcolor: "primary.main" }}>{business.business_name.slice(0, 1).toUpperCase()}</Avatar><Typography variant="body2" fontWeight={700}>{business.business_name}</Typography></Stack>}
            {location && <Stack direction="row" gap={0.5} alignItems="center"><LocationOnOutlinedIcon fontSize="small" /><Typography variant="body2">{location}</Typography></Stack>}
            <Typography variant="body2" component="a" href="#reviews" sx={{ color: "inherit", textUnderlineOffset: 4 }}>{hasRating ? `★ ${Number(average).toFixed(1)} · ${reviewCount} reviews` : "No reviews yet"}</Typography>
          </Stack>
        </Box>
        <Stack spacing={.5} sx={{ flexShrink: 0 }}>
          <Stack direction="row" gap={1} flexWrap="wrap">
            <Button size="small" variant="outlined" color="secondary" startIcon={<ShareRoundedIcon />} onClick={share}>Share profile</Button>
            <Button size="small" variant="outlined" color="secondary" startIcon={<WhatsAppIcon />} component="a" href={`https://wa.me/?text=${encodeURIComponent(`Check out ${service.name} on EezEvent: ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</Button>
          </Stack>
          {copied && <Typography variant="caption" color="text.secondary" role="status" aria-live="polite">Profile link copied. Ready to share.</Typography>}
        </Stack>
      </Stack>
    </Box>
    {images.length > 0 && <Box component="section" aria-label="Vendor portfolio" sx={{ display: "grid", gridTemplateColumns: images.length > 1 ? { xs: "repeat(4, minmax(0, 1fr))", md: images.length === 4 ? "1fr 1fr" : images.length < 5 ? "2fr 1fr" : "2fr 1fr 1fr" } : "1fr", gap: 1.5, borderRadius: 3, overflow: "hidden" }}>
      {images.slice(0, 5).map((image, index) => <ButtonBase aria-label={`View ${profileImageTitle(image, index)}`} onClick={() => setViewer({ kind: "portfolio", index })} key={image.id || index} sx={{ ...imageButton, position: "relative", gridColumn: index === 0 ? { xs: "1 / -1", md: images.length > 1 ? "1" : "1 / -1" } : "auto", gridRow: index === 0 ? { md: images.length === 3 || images.length >= 5 ? "span 2" : "auto" } : "auto", minWidth: 0 }}>
        <Box component="img" src={image.url} alt={image.caption || profileImageTitle(image, index)} title={profileImageTitle(image, index)} loading={index === 0 ? "eager" : "lazy"} sx={{ display: "block", width: "100%", height: index === 0 ? { xs: 260, md: images.length === 4 ? 204 : 420 } : { xs: 88, md: images.length > 2 ? 204 : 420 }, objectFit: "cover" }} />
        <Typography component="span" variant="body2" sx={imageTitleStyle}>{profileImageTitle(image, index)}</Typography>

      </ButtonBase>)}
    </Box>}
    {images.length > 1 && <Button size="small" startIcon={<PhotoLibraryOutlinedIcon />} onClick={() => setViewer({ kind: "portfolio", index: 0 })} sx={{ alignSelf: "flex-end" }}>View all {images.length} photos</Button>}
    <Paper sx={{ ...card, p: { xs: 2, md: 3 } }}><Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} gap={2}><Box><Typography variant="body2" color="text.secondary">{priceLabel}</Typography><Typography component="h2" variant="h5" fontWeight={700}>{priceText}</Typography></Box>{canInquire && (isAuthenticated ? <Button variant="contained" startIcon={<SendRoundedIcon />} onClick={() => setInquiryOpen(true)}>Request a quote</Button> : <Button component={RouterLink} to={`/login?account=client&next=${encodeURIComponent(inquiryPath)}`} variant="contained">Log in to inquire</Button>)}</Stack></Paper>
    {inquiriesUnavailable && <Alert severity="info">
      <Typography fontWeight={700}>In-app inquiries unavailable</Typography>
      <Typography variant="body2">This vendor does not currently have an active EezEvent subscription, so they can’t receive inquiries in the app.</Typography>
      {(business.phone || business.email) && <Typography variant="body2" sx={{ mt: .5 }}>You can use their listed contact details to reach them directly.</Typography>}
    </Alert>}
    {isDraft && <Alert severity="info">Draft preview — this service is not currently active or accepting inquiries.</Alert>}
    {canInquire && <VendorInquiry serviceSlug={service.slug} serviceId={serviceId} serviceName={service.name} returnTo={returnTo} open={inquiryOpen} onOpenChange={setInquiryOpen} initialEvent={initialInquiryEvent} />}
    {canInquire && <Box sx={{ display: { xs: "block", md: "none" }, position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 1100, bgcolor: "background.paper", p: 2, pb: "calc(16px + env(safe-area-inset-bottom, 0px))", boxShadow: 4 }}>{isAuthenticated ? <Button fullWidth variant="contained" onClick={() => setInquiryOpen(true)}>Request a quote</Button> : <Button fullWidth component={RouterLink} to={`/login?account=client&next=${encodeURIComponent(inquiryPath)}`} variant="contained">Log in to inquire</Button>}</Box>}
    <Box component="nav" aria-label="Profile sections" sx={{ display: "flex", gap: { xs: 3, md: 4 }, borderBottom: "var(--eez-border-6)", overflowX: "auto" }}>
      {[["about", "Overview"], ...(hasBusinessContact ? [["contact", "Business information"]] : []), ...(catalog.length ? [["services", "Packages & catalog"]] : []), ["reviews", "Reviews"], ...(images.length > 5 ? [["portfolio", "All photos"]] : [])].map(([id, label]) => <Button key={id} component="a" href={`#${id}`} sx={{ color: "text.primary", borderRadius: 0, px: 0, pb: 1, flexShrink: 0, "&:hover": { color: "var(--eez-ink-4)", background: "transparent" } }}>{label}</Button>)}
    </Box>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 310px" }, gap: { xs: 3, md: 4 }, alignItems: "start" }}>
    <Stack spacing={3} sx={{ minWidth: 0, "& > *[id]": { scrollMarginTop: 32 } }}>
    <Paper component="section" id="about" sx={card}><Typography component="h2" sx={sectionTitle}>About this service</Typography><Typography color="text.secondary" sx={{ lineHeight: 1.85, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{service.description || "The vendor hasn’t added a description yet."}</Typography>

    </Paper>
    {hasBusinessContact && <Paper component="section" id="contact" aria-labelledby="business-information-title" sx={{ ...card, p: { xs: 2, md: 2.5 } }}>
      <Typography component="h2" id="business-information-title" sx={{ ...sectionTitle, fontSize: { xs: 20, md: 22 }, mb: 1.5 }}>About the business</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, columnGap: 3, rowGap: 1.5, overflowWrap: "anywhere", "& .MuiLink-root": { typography: "body2", py: .25, color: "var(--eez-ink-3)", "&:hover": { color: "var(--eez-ink-4)" } } }}>
        {(business.contact_name || business.business_name) && <Stack direction="row" spacing={1} alignItems="flex-start">
          <PersonOutlineRoundedIcon fontSize="small" sx={{ color: "text.secondary", mt: .25 }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700}>{business.contact_name || business.business_name}</Typography>
            {business.contact_name && business.business_name && business.contact_name !== business.business_name && <Typography variant="body2" color="text.secondary">{business.business_name}</Typography>}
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
            return <Button key={key} component="a" href={href} target="_blank" rel="noopener noreferrer" variant="outlined" color="secondary" size="small" startIcon={<Icon fontSize="small" />} aria-label={`${label} (opens in a new tab)`}>{label}</Button>;
          })}
        </Stack>
      </Box>}
    </Paper>}
    {catalog.length > 0 && <Paper component="section" id="services" sx={card}><Typography component="h2" sx={sectionTitle}>Service packages & catalog</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" }, gap: 2 }}>
        {catalog.map((item, index) => <Paper key={item.id || index} sx={{ backgroundColor: "var(--eez-surface-17)", border: "var(--eez-border-7)", boxShadow: "none", borderRadius: 2, overflow: "hidden" }}>
          <ButtonBase onClick={() => setViewer({ kind: "catalog", index })} aria-label={`View ${item.title?.trim() || `service package ${index + 1}`}`} sx={{ ...imageButton, height: "100%", display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start" }}>
            {item.url && <Box sx={{ position: "relative", width: "100%" }}>
              <Box component="img" src={item.url} alt={item.title?.trim() || `Service package ${index + 1}`} title={item.title?.trim() || `Service package ${index + 1}`} loading="lazy" sx={{ display: "block", width: "100%", height: 190, objectFit: "cover" }} />
              {formatPrice(item.price) && <Typography component="span" sx={{ position: "absolute", bottom: 12, right: 12, maxWidth: "calc(100% - 24px)", px: 1.5, py: .75, borderRadius: 1.5, bgcolor: "background.paper", color: "text.primary", boxShadow: 2, typography: "body2", fontWeight: 700, overflowWrap: "anywhere", textAlign: "right", pointerEvents: "none" }}>{formatPrice(item.price)}</Typography>}
            </Box>}
            <Stack spacing={1.5} sx={{ p: 2.5, flex: 1, overflowWrap: "anywhere" }}>
              <Typography variant="overline" sx={{ color: "var(--eez-ink-5)", letterSpacing: ".1em" }}>Service package</Typography>
              <Typography component="h3" sx={{ fontSize: 21, fontWeight: 700, lineHeight: 1.3 }}>{item.title?.trim() || `Service package ${index + 1}`}</Typography>
              {(!item.url || !formatPrice(item.price)) && <Typography sx={{ fontWeight: 700, color: "var(--eez-ink-3)" }}>{formatPrice(item.price) || "Contact vendor for pricing"}</Typography>}
              <Box sx={{ flex: 1 }}><Typography variant="body2" fontWeight={700} sx={{ mb: .5 }}>Package details</Typography><Typography color="text.secondary" sx={{ whiteSpace: "pre-wrap", lineHeight: 1.75 }}>{item.notes?.trim() || "Package details haven’t been provided by the vendor yet."}</Typography></Box>
              <Typography sx={{ color: "var(--eez-ink-4)", fontWeight: 700, pt: 1 }}>View package & photos →</Typography>
            </Stack>
          </ButtonBase>
        </Paper>)}
      </Box>
    </Paper>}
    <Paper component="section" id="reviews" sx={card}><Typography component="h2" sx={sectionTitle}>Customer reviews</Typography>
      {reviewCount > 0 && average != null && <Typography color="text.secondary" sx={{ mb: 3, fontSize: 18 }}>{Number(average).toFixed(1)} out of 5 · {reviewCount} reviews</Typography>}
      {reviewError && <Alert severity="warning" sx={{ mb: 2 }}>{reviewError}</Alert>}
      {!reviews.length && !reviewError && <Typography color="text.secondary">No reviews yet.</Typography>}
      <Stack spacing={2}>{reviews.map(review => <Box key={review.id}>
        <Typography fontWeight={700}>{review.authorName || "EezEvent customer"}</Typography>
        <Rating value={Number(review.rating) || 0} readOnly size="small" />
        <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{review.comment}</Typography>
        {review.vendorResponse && <Box sx={{ ml: 2, mt: 1.5, p: 2, borderLeft: "3px solid", borderColor: "primary.main", backgroundColor: "var(--eez-surface-7)" }}>
          <Typography fontWeight={700}>Vendor response</Typography><Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{review.vendorResponse}</Typography>
        </Box>}
        <Divider sx={{ mt: 2 }} />
      </Box>)}</Stack>
      {offset < reviewCount && <Button sx={{ mt: 2 }} onClick={loadMore} disabled={moreLoading}>{moreLoading ? "Loading..." : "Load more reviews"}</Button>}
    </Paper>
    {images.length > 5 && <Paper component="section" id="portfolio" sx={card}>
      <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 2.5 }}><PhotoLibraryOutlinedIcon /><Typography component="h2" sx={{ ...sectionTitle, mb: 0 }}>Portfolio</Typography></Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5 }}>{images.slice(5).map((image, index) => <ButtonBase key={image.id || index} aria-label={`View ${profileImageTitle(image, index + 5)}`} onClick={() => setViewer({ kind: "portfolio", index: index + 5 })} sx={{ ...imageButton, position: "relative", borderRadius: 2, overflow: "hidden" }}><Box component="img" src={image.url} alt={image.caption || profileImageTitle(image, index + 5)} title={profileImageTitle(image, index + 5)} loading="lazy" sx={{ display: "block", width: "100%", height: { xs: 140, sm: 220 }, objectFit: "cover" }} /><Typography component="span" variant="body2" sx={imageTitleStyle}>{profileImageTitle(image, index + 5)}</Typography></ButtonBase>)}</Box>
    </Paper>}
    </Stack>
    <Paper component="aside" aria-label="Vendor details and sharing" sx={{
      ...card,
      p: 3,
      position: { md: "sticky" },
      // Clear the 84px sticky header and leave breathing room at both edges.
      top: { md: 108 },
      maxHeight: { md: "calc(100dvh - 132px)" },
      overflowY: { md: "auto" },
      overscrollBehaviorY: "contain",
    }}>
      <Typography variant="overline" sx={{ color: "var(--eez-ink-5)", letterSpacing: ".12em" }}>At a glance</Typography>
      <Typography component="h2" sx={{ fontSize: 22, fontWeight: 700, mt: 1, mb: 2 }}>{service.type_name || service.type || "Event service"}</Typography>
      {location && <Stack direction="row" spacing={1} sx={{ mb: 2 }}><LocationOnOutlinedIcon sx={{ color: "var(--eez-ink-5)" }} /><Typography color="text.secondary">{location}</Typography></Stack>}
      {service.price && <Box sx={{ py: 2, borderTop: "var(--eez-border-8)" }}><Typography variant="body2" color="text.secondary">{priceLabel}</Typography><Typography sx={{ fontSize: 28, fontWeight: 700, mt: .5 }}>{priceText}</Typography></Box>}
      {hasRating && <Stack direction="row" gap={1} alignItems="center" sx={{ mb: 2 }}><Rating value={Number(average)} precision={0.1} readOnly size="small" /><Typography variant="body2">{Number(average).toFixed(1)} ({reviewCount})</Typography></Stack>}
      <Divider sx={{ my: 2.5, borderColor: "var(--eez-outline-4)" }} />
      <Typography fontWeight={700} sx={{ mb: .5 }}>Planning together?</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.6 }}>Share this vendor with your event team, friends, or family.</Typography>
      <Stack spacing={1.25}>
        <Button variant="contained" startIcon={<ShareRoundedIcon />} onClick={share}>Share this vendor</Button>
        <Button variant="outlined" color="secondary" startIcon={<WhatsAppIcon />} component="a" href={`https://wa.me/?text=${encodeURIComponent(`Check out ${service.name} on EezEvent: ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer">Share on WhatsApp</Button>
      </Stack>
      <Divider sx={{ my: 2.5, borderColor: "divider" }} />
      {inquiriesUnavailable && <Typography variant="body2" color="text.secondary">In-app inquiries are unavailable because this vendor does not currently have an active EezEvent subscription.</Typography>}
      {canInquire && <Stack spacing={1.25}>
        {isAuthenticated ? <Button variant="contained" startIcon={<SendRoundedIcon />} onClick={() => setInquiryOpen(true)} disabled={!authReady}>Send an inquiry</Button> : <>
          <Button component={RouterLink} to={`/login?account=client&next=${encodeURIComponent(inquiryPath)}`} variant="contained" disabled={!authReady}>Log in to inquire</Button>
          <Button component={RouterLink} to={`/register?next=${encodeURIComponent(inquiryPath)}`} variant="outlined" color="secondary" disabled={!authReady}>Create an account</Button>
        </>}
      </Stack>}
    </Paper>
    </Box>
    <VendorMediaCarousel items={viewerItems} index={viewer?.index ?? -1} label={viewer?.kind === "catalog" ? "Service packages" : "Vendor portfolio"} onChange={index => setViewer(current => current ? { ...current, index } : null)} onClose={() => setViewer(null)} />
  </Stack>;
}
