import { Box } from '@mui/material';

export default function VendorProfileLogo({ src, name, size = 64 }) {
  if (!src) return null;
  return <Box component="img" src={src} alt={`${name || 'Vendor'} logo`} width={size} height={size} sx={{
    display: 'block', width: size, maxWidth: '100%', height: size, flexShrink: 0, aspectRatio: '1 / 1',
    objectFit: 'contain', boxSizing: 'border-box', border: '2px solid', borderColor: 'common.white',
    borderRadius: 2,
  }} />;
}
