'use client';

import { useMemo } from 'react';
import { Box } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import PDFPage from './PDFPage';
import PDFSidebar from './PDFSidebar';
import SidebarSkeleton from './SidebarSkeleton';
import PDFViewerSkeleton from './PDFViewerSkeleton';
import { useKeyboardShortcuts, getViewerShortcuts } from '../../hooks/useKeyboardShortcuts';

const SIDEBAR_WIDTH = 250;

interface PDFViewerProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export default function PDFViewer({ sidebarOpen, onToggleSidebar }: PDFViewerProps) {
  const {
    document,
    currentPage,
    scale,
    rotation,
    isLoading,
    goToPage,
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    rotate,
    closeDocument,
  } = usePDF();

  // Show loading skeleton
  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {sidebarOpen && <SidebarSkeleton />}
        <PDFViewerSkeleton />
      </Box>
    );
  }

  if (!document) {
    return null;
  }

  const goToFirstPage = () => goToPage(1);
  const goToLastPage = () => goToPage(document.numPages);
  const rotateClockwise = () => rotate(90);
  const rotateCounterClockwise = () => rotate(-90);

  // Setup keyboard shortcuts
  const shortcuts = useMemo(() => getViewerShortcuts({
    nextPage,
    previousPage,
    firstPage: goToFirstPage,
    lastPage: goToLastPage,
    zoomIn,
    zoomOut,
    rotateClockwise,
    rotateCounterClockwise,
    toggleSidebar: onToggleSidebar,
    closeDocument,
  }), [
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    closeDocument,
    onToggleSidebar,
    document.numPages,
  ]);

  useKeyboardShortcuts({ shortcuts, enabled: true });

  return (
    <Box
      sx={{
        display: 'flex',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Sidebar with Thumbnails and Outline */}
      {sidebarOpen && <PDFSidebar open={sidebarOpen} onClose={onToggleSidebar} />}

      {/* PDF Display Area */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          bgcolor: 'grey.200',
          p: 3,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          position: 'relative',
        }}
      >
        <PDFPage
          documentProxy={document.proxy}
          pageNumber={currentPage}
          scale={scale}
          rotation={rotation}
        />
      </Box>
    </Box>
  );
}
