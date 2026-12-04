'use client';

import { useRef, useCallback, memo, useEffect } from 'react';
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso';
import { Box, Typography } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import PDFThumbnail from './PDFThumbnail';

interface VirtualizedThumbnailListProps {
  width?: number;
  height: number;
}

const ITEM_HEIGHT = 180; // Height for each thumbnail item

interface ThumbnailItemProps {
  index: number;
}

export default function VirtualizedThumbnailList({ 
  width = 200, 
  height 
}: VirtualizedThumbnailListProps) {
  const { document, currentPage, goToPage } = usePDF();
  const { editState } = usePDFEditor();
  const { activePages, totalActivePages } = useLivePageState();
  const virtuosoRef = useRef<VirtuosoHandle>(null);

  // Auto-scroll to current page
  useEffect(() => {
    if (virtuosoRef.current && currentPage > 0) {
      virtuosoRef.current.scrollToIndex({
        index: currentPage - 1,
        behavior: 'smooth',
        align: 'center'
      });
    }
  }, [currentPage]);

  if (!document) return null;

  // Memoized item renderer
  const ItemRenderer = memo(({ index }: ThumbnailItemProps) => {
    const actualPageNumber = activePages[index];
    const displayPageNumber = index + 1;
    const isActive = currentPage === displayPageNumber;
    const isDeleted = editState.deletedPages.has(actualPageNumber);

    return (
      <Box
        sx={{
          px: 1,
          pb: 1,
          opacity: isDeleted ? 0.5 : 1,
          position: 'relative',
        }}
      >
        {/* Display position label */}
        <Typography
          variant="caption"
          sx={{
            position: 'absolute',
            top: 8,
            left: 12,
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
              top: 8,
              right: 12,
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
  });

  ItemRenderer.displayName = 'ThumbnailItem';

  return (
    <Virtuoso
      ref={virtuosoRef}
      style={{ height, width }}
      totalCount={totalActivePages}
      itemContent={(index) => <ItemRenderer index={index} />}
      overscan={3} // Render 3 extra items above and below viewport
    />
  );
}
