'use client';

import { Box, Drawer, IconButton, Divider, Typography } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { usePDF } from '../../context/PDFContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import VirtualizedThumbnailList from './VirtualizedThumbnailList';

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
      <Box sx={{ display: 'flex', alignItems: 'center', p: 1 }}>
        <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
          Pages ({totalActivePages}/{document.numPages})
        </Typography>
        {!embedded && (
          <IconButton size="small" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
      
      <Divider />
      
      {/* Virtualized list for better performance */}
      <Box sx={{ flex: 1 }}>
        <VirtualizedThumbnailList 
          width={DRAWER_WIDTH} 
          height={window.innerHeight - 100} // Adjust based on header/toolbar height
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
        },
      }}
    >
      {content}
    </Drawer>
  );
}
