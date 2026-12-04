'use client';

import { useMemo, useEffect, useCallback } from 'react';
import { Box } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import PDFPage from './PDFPage';
import PDFScrollView from './PDFScrollView';
import PDFSidebar from './PDFSidebar';
import SidebarSkeleton from './SidebarSkeleton';
import PDFViewerSkeleton from './PDFViewerSkeleton';
import { useKeyboardShortcuts, getViewerShortcuts } from '../../hooks/useKeyboardShortcuts';
import { useLivePageState } from '../../hooks/useLivePageState';

const SIDEBAR_WIDTH = 250;

interface PDFViewerProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  viewMode?: 'single' | 'continuous';
}

export default function PDFViewer({ sidebarOpen, onToggleSidebar, viewMode = 'continuous' }: PDFViewerProps) {
  const {
    document,
    currentPage,
    scale,
    rotation,
    isLoading,
    goToPage,
    nextPage: contextNextPage,
    previousPage: contextPreviousPage,
    zoomIn,
    zoomOut,
    rotate,
    closeDocument,
  } = usePDF();

  // Get live page state considering editor modifications
  // MUST be called before any conditional returns
  const {
    activePages,
    visiblePageNumber,
    pageRotation,
    totalActivePages,
    isCurrentPageDeleted,
  } = useLivePageState();

  const isContinuous = viewMode === 'continuous';

  // Smart navigation that skips deleted pages
  const nextPage = useCallback(() => {
    if (currentPage < totalActivePages) {
      goToPage(currentPage + 1);
    }
  }, [currentPage, totalActivePages, goToPage]);

  const previousPage = useCallback(() => {
    if (currentPage > 1) {
      goToPage(currentPage - 1);
    }
  }, [currentPage, goToPage]);

  const goToFirstPage = useCallback(() => {
    goToPage(1);
  }, [goToPage]);

  const goToLastPage = useCallback(() => {
    goToPage(totalActivePages);
  }, [totalActivePages, goToPage]);

  const rotateClockwise = useCallback(() => rotate(90), [rotate]);
  const rotateCounterClockwise = useCallback(() => rotate(-90), [rotate]);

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
    goToFirstPage,
    goToLastPage,
    zoomIn,
    zoomOut,
    rotateClockwise,
    rotateCounterClockwise,
    onToggleSidebar,
    closeDocument,
  ]);

  useKeyboardShortcuts({ shortcuts, enabled: !!document && !isLoading });

  // Auto-navigate if current page is beyond available pages
  useEffect(() => {
    if (document && isCurrentPageDeleted && totalActivePages > 0) {
      // Navigate to last available page if beyond
      goToPage(Math.min(currentPage, totalActivePages));
    }
  }, [isCurrentPageDeleted, currentPage, totalActivePages, goToPage, document]);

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

      {/* PDF Display Area - Conditional Rendering based on View Mode */}
      {isContinuous ? (
        // Continuous Scroll View - All pages in scrollable container
        <PDFScrollView scale={scale} rotation={rotation} />
      ) : (
        // Single Page View - Original behavior
        <Box
          sx={{
            flex: 1,
            overflow: 'auto',
            bgcolor: 'background.default',
            p: { xs: 1.5, sm: 3 },
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            position: 'relative',
            '& > *': { flexShrink: 0 },
          }}
        >
          <PDFPage
            documentProxy={document.proxy}
            pageNumber={visiblePageNumber}
            scale={scale}
            rotation={rotation}
            editorRotation={pageRotation}
          />
        </Box>
      )}
    </Box>
  );
}
