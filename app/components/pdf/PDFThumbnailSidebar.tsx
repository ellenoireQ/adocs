'use client';

import { Box, Drawer, IconButton, Divider, Typography, Toolbar } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { usePDF } from '../../context/PDFContext';
import PDFThumbnail from './PDFThumbnail';

interface PDFThumbnailSidebarProps {
  open: boolean;
  onClose: () => void;
  embedded?: boolean; // If true, renders without Drawer wrapper
}

const DRAWER_WIDTH = 200;

export default function PDFThumbnailSidebar({ open, onClose, embedded = false }: PDFThumbnailSidebarProps) {
  const { document, currentPage, goToPage } = usePDF();

  if (!document) return null;

  const thumbnails = Array.from({ length: document.numPages }, (_, i) => i + 1);

  const content = (
    <Box
      sx={{
        p: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      {thumbnails.map((pageNum) => (
        <PDFThumbnail
          key={pageNum}
          document={document}
          pageNumber={pageNum}
          isActive={currentPage === pageNum}
          onClick={() => goToPage(pageNum)}
        />
      ))}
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
      <Box sx={{ display: 'flex', alignItems: 'center', p: 1 }}>
        <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
          Pages ({document.numPages})
        </Typography>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      
      <Divider />
      
      <Box sx={{ overflow: 'auto' }}>
        {content}
      </Box>
    </Drawer>
  );
}
