'use client';

import { useEffect, useRef, useState } from 'react';
import { Box, Paper, Typography, CircularProgress } from '@mui/material';
import type { PDFPageProxy } from 'pdfjs-dist';
import type { PDFDocument } from '../../types/pdf.types';

interface PDFThumbnailProps {
  document: PDFDocument;
  pageNumber: number;
  isActive: boolean;
  onClick: () => void;
}

export default function PDFThumbnail({
  document,
  pageNumber,
  isActive,
  onClick,
}: PDFThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const renderThumbnail = async () => {
      if (!canvasRef.current) return;

      try {
        setIsLoading(true);
        setError(null);

        const page: PDFPageProxy = await document.proxy.getPage(pageNumber);
        
        if (isCancelled) return;

        const viewport = page.getViewport({ scale: 0.2 }); // Small scale for thumbnails
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        if (!context) {
          throw new Error('Failed to get canvas context');
        }

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
        };

        await page.render(renderContext as any).promise;

        if (!isCancelled) {
          setIsLoading(false);
        }

        page.cleanup();
      } catch (err) {
        if (!isCancelled) {
          console.error(`Failed to render thumbnail for page ${pageNumber}:`, err);
          setError('Render failed');
          setIsLoading(false);
        }
      }
    };

    renderThumbnail();

    return () => {
      isCancelled = true;
    };
  }, [document, pageNumber]);

  return (
    <Paper
      elevation={isActive ? 8 : 2}
      onClick={onClick}
      sx={{
        p: 1,
        cursor: 'pointer',
        border: isActive ? 2 : 0,
        borderColor: 'primary.main',
        transition: 'all 0.2s',
        '&:hover': {
          elevation: 4,
          borderColor: 'primary.light',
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
          bgcolor: 'grey.100',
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
        <canvas
          ref={canvasRef}
          style={{
            maxWidth: '100%',
            height: 'auto',
            display: isLoading ? 'none' : 'block',
          }}
        />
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
