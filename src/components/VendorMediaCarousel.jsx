"use client";
import { formatPrice } from "../lib/formatPrice";

import { useRef } from "react";
import { Box, Button, Dialog, DialogContent, DialogTitle, IconButton, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

export default function VendorMediaCarousel({ items, index, onChange, onClose, label, footer, compact = false, renderDetails, renderMedia, emptyImage, emptyImageText = "No image available for this package." }) {
  const touchStart = useRef(null);
  const item = items[index];
  const move = direction => onChange((index + direction + items.length) % items.length);
  return <Dialog open={Boolean(item)} onClose={onClose} maxWidth={compact ? "md" : "lg"} fullWidth aria-labelledby="vendor-media-title"
    onKeyDown={event => {
      if (items.length < 2) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        move(event.key === "ArrowLeft" ? -1 : 1);
      }
    }} PaperProps={{ sx: { background: "var(--eez-surface-16)", borderRadius: 3, ...(compact && { height: { xs: "min(700px, calc(100dvh - 32px))", md: "min(540px, calc(100dvh - 64px))" }, m: { xs: 2, sm: 4 }, width: { xs: "calc(100% - 32px)", sm: "calc(100% - 64px)" } }) } }}>
    {item && <>
      <DialogTitle id="vendor-media-title" sx={{ pr: 7 }}>{label}</DialogTitle>
      <IconButton aria-label="Close image viewer" onClick={onClose} sx={{ position: "absolute", right: 12, top: 12 }}><CloseRoundedIcon /></IconButton>
      <DialogContent sx={{ pt: 0, ...(compact && { display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.2fr) minmax(0, 1fr)" }, gridTemplateRows: { xs: "minmax(160px, 40%) minmax(0, 1fr) auto", md: "minmax(0, 1fr) auto" }, gap: 2, overflow: "hidden" }) }}>
        <Box onTouchStart={event => { touchStart.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }}
          onTouchEnd={event => {
            const start = touchStart.current;
            touchStart.current = null;
            if (!start || items.length < 2) return;
            const dx = event.changedTouches[0].clientX - start.x;
            const dy = event.changedTouches[0].clientY - start.y;
            if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
          }} sx={{ position: "relative", background: "var(--eez-surface-26)", borderRadius: 2, overflow: "hidden", ...(compact && { minHeight: 0, height: "100%" }) }}>
          {renderMedia ? renderMedia(item) : item.url ? <Box key={item.url} component="img" src={item.url} alt={item.title || item.caption || label} title={item.title || item.caption || label} sx={{ display: "block", width: "100%", height: { xs: "42vh", md: "58vh" }, objectFit: "contain" }} /> : (emptyImage ?? <Typography sx={{ p: 6, textAlign: "center" }}>{emptyImageText}</Typography>)}
          {item.package && item.url && formatPrice(item.price) && <Typography component="span" sx={{ position: "absolute", bottom: 12, right: 12, maxWidth: "calc(100% - 24px)", px: 1.5, py: .75, borderRadius: 1.5, bgcolor: "background.paper", color: "text.primary", boxShadow: 2, typography: "body2", fontWeight: 700, overflowWrap: "anywhere", textAlign: "right", pointerEvents: "none" }}>{formatPrice(item.price)}</Typography>}
        </Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ my: compact ? 0 : 2, ...(compact && { gridColumn: "1 / -1", gridRow: { xs: 3, md: 2 } }) }}>
          <Button startIcon={<ChevronLeftRoundedIcon />} onClick={() => move(-1)} disabled={items.length < 2} sx={{ color: "text.primary" }}>Previous</Button>
          <Typography role="status" aria-live="polite" variant="body2">{index + 1} / {items.length}</Typography>
          <Button endIcon={<ChevronRightRoundedIcon />} onClick={() => move(1)} disabled={items.length < 2} sx={{ color: "text.primary" }}>Next</Button>
        </Stack>
        <Box sx={{ overflowWrap: "anywhere", ...(compact && { minHeight: 0, overflowY: "auto", gridColumn: { xs: 1, md: 2 }, gridRow: { xs: 2, md: 1 } }) }}>
          {renderDetails ? renderDetails(item) : <>
          <Typography component="h3" variant="h6">{item.title || item.caption || `${label} ${index + 1}`}</Typography>
          {item.package && (!item.url || !formatPrice(item.price)) && <Typography sx={{ color: "var(--eez-ink-3)", fontWeight: 700, mt: 1 }}>{formatPrice(item.price) || "Contact vendor for pricing"}</Typography>}
          {(item.notes || item.package) && <Typography color="text.secondary" sx={{ mt: 1, whiteSpace: "pre-wrap", lineHeight: 1.8 }}>{item.notes?.trim() || "Package details haven’t been provided by the vendor yet."}</Typography>}
          </>}
          {compact && footer && <Box sx={{ mt: 2 }}>{footer}</Box>}
        </Box>
        {!compact && footer && <Box sx={{ mt: 2 }}>{footer}</Box>}
      </DialogContent>
    </>}
  </Dialog>;
}
