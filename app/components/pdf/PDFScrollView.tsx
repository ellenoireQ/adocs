'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { Box } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import PDFPage from './PDFPage';

interface PDFScrollViewProps {
  scale: number;
  rotation: number;
}

export default function PDFScrollView({ scale, rotation }: PDFScrollViewProps) {
  const { document, currentPage, goToPage } = usePDF();
  const { activePages, pageRotation } = useLivePageState();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const [isScrolling, setIsScrolling] = useState(false);

  // Update current page based on scroll position
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || isScrolling) return;

    const container = scrollContainerRef.current;
    const scrollTop = container.scrollTop;
    const containerHeight = container.clientHeight;
    const scrollCenter = scrollTop + containerHeight / 2;

    // Find which page is in the center of viewport
    let closestPage = 1;
    let minDistance = Infinity;

    pageRefs.current.forEach((pageElement, displayIndex) => {
      const rect = pageElement.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const pageCenter = rect.top - containerRect.top + scrollTop + rect.height / 2;
      const distance = Math.abs(pageCenter - scrollCenter);

      if (distance < minDistance) {
        minDistance = distance;
        closestPage = displayIndex;
      }
    });

    if (closestPage !== currentPage) {
      goToPage(closestPage);
    }
  }, [currentPage, goToPage, isScrolling]);

  // Throttled scroll handler
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    let timeoutId: NodeJS.Timeout;
    const throttledScroll = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleScroll();
      }, 150);
    };

    container.addEventListener('scroll', throttledScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', throttledScroll);
      clearTimeout(timeoutId);
    };
  }, [handleScroll]);

  // Scroll to current page when it changes externally (e.g., from toolbar)
  useEffect(() => {
    if (!scrollContainerRef.current) return;

    const pageElement = pageRefs.current.get(currentPage);
    if (pageElement) {
      setIsScrolling(true);
      pageElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      
      // Reset scrolling flag after animation
      setTimeout(() => {
        setIsScrolling(false);
      }, 500);
    }
  }, [currentPage]);

  if (!document) return null;

  return (
    <Box
      ref={scrollContainerRef}
      sx={{
        flex: 1,
        overflow: 'auto',
        bgcolor: 'background.default',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        position: 'relative',
      }}
    >
      {activePages.map((actualPageNumber, displayIndex) => {
        const displayPageNumber = displayIndex + 1;
        
        return (
          <Box
            key={actualPageNumber}
            ref={(el) => {
              if (el) {
                pageRefs.current.set(displayPageNumber, el);
              } else {
                pageRefs.current.delete(displayPageNumber);
              }
            }}
            sx={{
              position: 'relative',
              mb: 2,
              // Add page number indicator
              '&::before': {
                content: `"Page ${displayPageNumber}"`,
                position: 'absolute',
                top: -24,
                left: '50%',
                transform: 'translateX(-50%)',
                fontSize: '0.75rem',
                color: 'text.secondary',
                bgcolor: 'background.paper',
                px: 1,
                py: 0.5,
                borderRadius: 1,
                zIndex: 1,
                opacity: 0.8,
                border: 1,
                borderColor: 'divider',
              },
            }}
          >
            <PDFPage
              documentProxy={document.proxy}
              pageNumber={actualPageNumber}
              scale={scale}
              rotation={rotation}
              editorRotation={pageRotation}
            />
          </Box>
        );
      })}
    </Box>
  );
}
