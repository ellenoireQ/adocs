'use client';

import { useState, useMemo } from 'react';
import { Box } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import PDFToolbar from './PDFToolbar';
import PDFPage from './PDFPage';
import PDFSidebar from './PDFSidebar';
import { useKeyboardShortcuts, getViewerShortcuts } from '../../hooks/useKeyboardShortcuts';

const SIDEBAR_WIDTH = 250;

export default function PDFViewer() {
  const {
    document,
    currentPage,
    scale,
    rotation,
    goToPage,
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    rotate,
    closeDocument,
  } = usePDF();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!document) {
    return null;
  }

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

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
    toggleSidebar,
    closeDocument,
  }), [
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    closeDocument,
    document.numPages,
  ]);

  useKeyboardShortcuts({ shortcuts, enabled: true });

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
      }}
    >
      {/* Toolbar */}
      <PDFToolbar
        currentPage={currentPage}
        totalPages={document.numPages}
        scale={scale}
        fileName={document.fileName}
        onPageChange={goToPage}
        onNextPage={nextPage}
        onPreviousPage={previousPage}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onRotate={rotateClockwise}
        onClose={closeDocument}
        onToggleSidebar={toggleSidebar}
        sidebarOpen={sidebarOpen}
      />

      {/* Main workspace with sidebar */}
      <Box
        sx={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
        }}
      >
        {/* Sidebar with Thumbnails and Outline */}
        <PDFSidebar open={sidebarOpen} onClose={toggleSidebar} />

        {/* PDF Display Area */}
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            bgcolor: 'grey.200',
            p: 3,
            display: 'flex',
            justifyContent: 'center',
            transition: 'margin 0.3s',
            marginLeft: sidebarOpen ? `${SIDEBAR_WIDTH}px` : 0,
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
    </Box>
  );
}
