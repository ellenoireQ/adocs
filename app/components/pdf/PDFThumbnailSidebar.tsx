'use client';

import { Box, Drawer, IconButton, Divider, Typography, alpha } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import VirtualizedThumbnailList from './VirtualizedThumbnailList';
import { X as CloseIcon } from 'lucide-react';

interface PDFThumbnailSidebarProps {
  open: boolean;
  onClose: () => void;
  embedded?: boolean; // If true, renders without Drawer wrapper
}

const DRAWER_WIDTH = 200;

export default function PDFThumbnailSidebar({ open, onClose, embedded = false }: PDFThumbnailSidebarProps) {
  const { document } = usePDF();
  const { totalActivePages } = useLivePageState();

  if (!document) return null;

  const content = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', p: 1.25 }}>
        <Typography variant="subtitle2" sx={{ flexGrow: 1, fontWeight: 600 }}>
          Pages
          <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.75 }}>
            {totalActivePages} of {document.numPages}
          </Typography>
        </Typography>
        {!embedded && (
          <IconButton size="small" onClick={onClose}>
            <CloseIcon size={18}  strokeWidth={1.75}/>
          </IconButton>
        )}
      </Box>
      
      <Divider />
      
      {/* Virtualized list for better performance */}
      <Box sx={{ flex: 1, minHeight: 0 }}>
        <VirtualizedThumbnailList 
          width={embedded ? '100%' : DRAWER_WIDTH}
          height={embedded ? '100%' : window.innerHeight - 100}
        />
      </Box>
    </Box>
  );

  // If embedded mode, just return content without Drawer
  if (embedded) {
    return content;
  }

  // Otherwise, render with Drawer (original behavior)
  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={open}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          position: 'relative', // Make it relative instead of fixed
          bgcolor: (t) => alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.14 : 0.07),
          borderRight: 2,
          borderColor: 'primary.main',
        },
      }}
    >
      {content}
    </Drawer>
  );
}
