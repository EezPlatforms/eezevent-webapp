import { Box } from '@mui/material';

export default function VendorProfileLogo({ src, name }) {
  if (!src) return null;
  return <Box component="img" src={src} alt={`${name || 'Vendor'} logo`} width={64} height={64} sx={{
    display: 'block', width: 64, maxWidth: '100%', height: 64, flexShrink: 0, aspectRatio: '1 / 1',
    objectFit: 'contain', boxSizing: 'border-box', border: '2px solid', borderColor: 'common.white',
    borderRadius: 2,
  }} />;
}
