'use client';

import { Box, Drawer, IconButton, Divider, Typography, Toolbar } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import PDFThumbnail from './PDFThumbnail';

interface PDFThumbnailSidebarProps {
  open: boolean;
  onClose: () => void;
  embedded?: boolean; // If true, renders without Drawer wrapper
}

const DRAWER_WIDTH = 200;

export default function PDFThumbnailSidebar({ open, onClose, embedded = false }: PDFThumbnailSidebarProps) {
  const { document, currentPage, goToPage } = usePDF();
  const { editState } = usePDFEditor();
  const { activePages, totalActivePages } = useLivePageState();

  if (!document) return null;

  const content = (
    <Box
      sx={{
        p: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
      }}
    >
      {activePages.map((actualPageNumber, displayIndex) => {
        const displayPageNumber = displayIndex + 1; // 1-based display index
        const isActive = currentPage === displayPageNumber;
        const isDeleted = editState.deletedPages.has(actualPageNumber);
        
        return (
          <Box
            key={actualPageNumber}
            sx={{
              opacity: isDeleted ? 0.5 : 1,
              position: 'relative',
            }}
          >
            {/* Display position label */}
            <Typography
              variant="caption"
              sx={{
                position: 'absolute',
                top: 4,
                left: 4,
                zIndex: 2,
                bgcolor: isActive ? 'primary.main' : 'background.paper',
                color: isActive ? 'primary.contrastText' : 'text.primary',
                px: 0.5,
                py: 0.25,
                borderRadius: 0.5,
                fontWeight: 'bold',
                fontSize: '0.7rem',
                boxShadow: 1,
              }}
            >
              {displayPageNumber}
            </Typography>
            
            {/* Original page number label (if different) */}
            {actualPageNumber !== displayPageNumber && (
              <Typography
                variant="caption"
                sx={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  zIndex: 2,
                  bgcolor: 'info.main',
                  color: 'info.contrastText',
                  px: 0.5,
                  py: 0.25,
                  borderRadius: 0.5,
                  fontSize: '0.65rem',
                  boxShadow: 1,
                }}
              >
                orig: {actualPageNumber}
              </Typography>
            )}
            
            <PDFThumbnail
              document={document}
              pageNumber={actualPageNumber}
              isActive={isActive}
              onClick={() => goToPage(displayPageNumber)}
            />
          </Box>
        );
      })}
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
          Pages ({totalActivePages}/{document.numPages})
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
