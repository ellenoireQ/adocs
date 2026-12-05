'use client';

import { useCallback, useEffect, useRef, type UIEvent } from 'react';
import { Box } from '@mui/material';
import { Virtuoso, type VirtuosoHandle } from 'react-virtuoso';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import PDFPage from './PDFPage';

interface PDFScrollViewProps {
  scale: number;
  rotation: number;
}

export default function PDFScrollView({ scale, rotation }: PDFScrollViewProps) {
  const { document, currentPage, goToPage } = usePDF();
  const { editState } = usePDFEditor();
  const { activePages } = useLivePageState();
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollDrivenPageRef = useRef<number | null>(null);

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    if (!document) return;

    const container = event.currentTarget;
    if (scrollTimeoutRef.current !== null) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      const containerRect = container.getBoundingClientRect();
      const viewportCenter = containerRect.top + container.clientHeight / 2;
      const renderedPages = container.querySelectorAll<HTMLElement>('[data-display-page]');

      let closestPage: number | null = null;
      let closestDistance = Infinity;

      renderedPages.forEach((element) => {
        const pageNumber = Number(element.dataset.displayPage);
        const rect = element.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - viewportCenter);

        if (Number.isFinite(pageNumber) && distance < closestDistance) {
          closestPage = pageNumber;
          closestDistance = distance;
        }
      });

      if (closestPage !== null && closestPage !== currentPage) {
        scrollDrivenPageRef.current = closestPage;
        goToPage(closestPage);
      }
    }, 120);
  }, [currentPage, document, goToPage]);

  useEffect(() => {
    if (!document || activePages.length === 0) return;

    if (scrollDrivenPageRef.current === currentPage) {
      scrollDrivenPageRef.current = null;
      return;
    }

    scrollDrivenPageRef.current = null;
    virtuosoRef.current?.scrollToIndex({
      index: Math.max(0, Math.min(currentPage - 1, activePages.length - 1)),
      align: 'center',
      behavior: 'smooth',
    });
  }, [activePages, currentPage, document]);

  useEffect(() => () => {
    if (scrollTimeoutRef.current !== null) {
      clearTimeout(scrollTimeoutRef.current);
    }
  }, []);

  if (!document) return null;

  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        bgcolor: 'background.default',
        position: 'relative',
        '& .MuiPaper-root': { borderColor: 'divider' },
      }}
    >
      <Virtuoso
        ref={virtuosoRef}
        style={{ height: '100%', width: '100%' }}
        totalCount={activePages.length}
        computeItemKey={(index) => activePages[index] ?? index}
        increaseViewportBy={{ top: 400, bottom: 400 }}
        onScroll={handleScroll}
        itemContent={(displayIndex) => {
          const actualPageNumber = activePages[displayIndex];
          if (actualPageNumber === undefined) return null;

          const displayPageNumber = displayIndex + 1;
          const editorRotation = editState.rotatedPages.get(actualPageNumber) || 0;
          const blank = actualPageNumber < 0
            ? editState.blankPages.find((b) => b.id === actualPageNumber)
            : undefined;

          return (
            <Box
              data-display-page={displayPageNumber}
              sx={{
                position: 'relative',
                display: 'flex',
                justifyContent: 'center',
                px: { xs: 1.5, sm: 3 },
                pt: 3,
                pb: 3,
                '&::before': {
                  content: `"Page ${displayPageNumber}"`,
                  position: 'absolute',
                  top: 3,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: '0.75rem',
                  color: 'text.secondary',
                  bgcolor: 'background.paper',
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  zIndex: 1,
                  opacity: 0.9,
                  border: 1,
                  borderColor: 'divider',
                  fontWeight: 600,
                },
              }}
            >
              {blank ? (
                <Box
                  aria-label="Blank page"
                  sx={{
                    width: blank.width * scale,
                    height: blank.height * scale,
                    maxWidth: '100%',
                    bgcolor: '#fff',
                    boxShadow: 1,
                    borderRadius: 0.5,
                  }}
                />
              ) : (
                <PDFPage
                  documentProxy={document.proxy}
                  pageNumber={actualPageNumber}
                  scale={scale}
                  rotation={rotation}
                  editorRotation={editorRotation}
                />
              )}
            </Box>
          );
        }}
      />
    </Box>
  );
}
