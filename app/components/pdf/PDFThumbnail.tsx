'use client';

import { useEffect, useRef, useState, memo } from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import type { PDFPageProxy, RenderTask } from 'pdfjs-dist';

type RenderParameters = Parameters<PDFPageProxy['render']>[0];
import type { PDFDocument } from '../../types/pdf.types';

interface PDFThumbnailProps {
  document: PDFDocument;
  pageNumber: number;
  isActive: boolean;
  onClick: () => void;
}

// Cache untuk menyimpan rendered thumbnails
const thumbnailCache = new Map<string, string>();

function PDFThumbnail({
  document,
  pageNumber,
  isActive,
  onClick,
}: PDFThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [imageData, setImageData] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: RenderTask | null = null;

    const renderThumbnail = async () => {
      if (!canvasRef.current) return;

      try {
        // Check cache first
        const cacheKey = `${document.fileName}-${pageNumber}`;
        const cached = thumbnailCache.get(cacheKey);
        
        if (cached) {
          setImageData(cached);
          setIsLoading(false);
          return;
        }

        setIsLoading(true);
        setError(null);

        const page: PDFPageProxy = await document.proxy.getPage(pageNumber);
        
        if (isCancelled) {
          page.cleanup();
          return;
        }

        // Smaller scale for better performance
        const viewport = page.getViewport({ scale: 0.15 });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', { 
          alpha: false,
          willReadFrequently: false 
        });

        if (!context) {
          throw new Error('Failed to get canvas context');
        }

        // Set canvas size without DPR scaling for thumbnails
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          intent: 'thumbnail', // Hint to PDF.js for optimization
        };

        renderTask = page.render(renderContext as RenderParameters);
        await renderTask.promise;

        if (!isCancelled) {
          // Convert to data URL and cache it
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          thumbnailCache.set(cacheKey, dataUrl);
          setImageData(dataUrl);
          setIsLoading(false);
        }

        page.cleanup();
      } catch (err: unknown) {
        if (!isCancelled && (err as { name?: string })?.name !== 'RenderingCancelledException') {
          console.error(`Failed to render thumbnail for page ${pageNumber}:`, err);
          setError('Render failed');
          setIsLoading(false);
        }
      }
    };

    renderThumbnail();

    return () => {
      isCancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [document, pageNumber]);

  return (
    <Paper
      variant="outlined"
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Go to page ${pageNumber}`}
      aria-pressed={isActive}
      sx={{
        p: 1,
        cursor: 'pointer',
        border: 1,
        borderColor: isActive ? 'primary.main' : 'divider',
        bgcolor: isActive ? 'action.selected' : 'background.paper',
        transition: 'border-color 160ms ease, background-color 160ms ease, transform 160ms ease',
        '&:hover': {
          borderColor: isActive ? 'primary.main' : 'text.secondary',
          bgcolor: 'action.hover',
          transform: 'translateY(-1px)',
        },
        '&:focus-visible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: 2,
        },
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 120,
          bgcolor: 'background.default',
        }}
      >
        {isLoading && (
          <Box
            sx={{
              position: 'absolute',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CircularProgress size={24} />
          </Box>
        )}
        {error && (
          <Typography variant="caption" color="error">
            {error}
          </Typography>
        )}
        {/* Use img tag for cached images, canvas for initial render */}
        {imageData ? (
          <img
            src={imageData}
            alt={`Page ${pageNumber}`}
            style={{
              maxWidth: '100%',
              height: 'auto',
              display: 'block',
            }}
          />
        ) : (
          <canvas
            ref={canvasRef}
            style={{
              maxWidth: '100%',
              height: 'auto',
              display: isLoading ? 'none' : 'block',
            }}
          />
        )}
      </Box>
      <Typography
        variant="caption"
        align="center"
        sx={{ mt: 0.5, fontWeight: isActive ? 'bold' : 'normal', display: 'block' }}
      >
        {pageNumber}
      </Typography>
    </Paper>
  );
}

export default memo(PDFThumbnail);
