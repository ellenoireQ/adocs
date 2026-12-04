'use client';

import { useRef, useEffect, useState } from 'react';
import { Box, CircularProgress, Paper } from '@mui/material';
import type { PDFDocumentProxy } from 'pdfjs-dist';

interface PDFPageProps {
  documentProxy: PDFDocumentProxy;
  pageNumber: number;
  scale?: number;
  rotation?: number;
}

export default function PDFPage({
  documentProxy,
  pageNumber,
  scale = 1.0,
  rotation = 0,
}: PDFPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let renderTask: any = null;

    const renderPage = async () => {
      if (!canvasRef.current) return;

      setIsRendering(true);
      setError(null);

      try {
        const page = await documentProxy.getPage(pageNumber);
        
        if (!isMounted) {
          page.cleanup();
          return;
        }

        // Calculate viewport with scale and rotation
        const viewport = page.getViewport({ scale, rotation });

        // Prepare canvas
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        
        if (!context) {
          throw new Error('Could not get canvas context');
        }

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        // Render PDF page
        renderTask = page.render({
          canvasContext: context,
          viewport: viewport,
        } as any);

        await renderTask.promise;

        if (isMounted) {
          setIsRendering(false);
        }

        page.cleanup();
      } catch (err: any) {
        if (isMounted && err?.name !== 'RenderingCancelledException') {
          setError('Failed to render page');
          setIsRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      isMounted = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [documentProxy, pageNumber, scale, rotation]);

  return (
    <Box
      sx={{
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: 400,
      }}
    >
      {isRendering && (
        <Box
          sx={{
            position: 'absolute',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Box sx={{ color: 'error.main', p: 2 }}>
          {error}
        </Box>
      )}

      <Paper
        elevation={3}
        sx={{
          display: 'inline-block',
          lineHeight: 0,
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: 'block',
            maxWidth: '100%',
            height: 'auto',
          }}
        />
      </Paper>
    </Box>
  );
}
