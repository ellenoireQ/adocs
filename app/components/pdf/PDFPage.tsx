'use client';

import { useRef, useEffect, useState } from 'react';
import { Box, CircularProgress, Paper } from '@mui/material';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import AnnotationLayer from './AnnotationLayer';

interface PDFPageProps {
  documentProxy: PDFDocumentProxy;
  pageNumber: number;
  scale?: number;
  rotation?: number;
  editorRotation?: number; // Additional rotation from editor
}

// Cache untuk rendered pages
const pageCache = new Map<string, ImageBitmap>();
const MAX_CACHE_SIZE = 10; // Cache max 10 pages

export default function PDFPage({
  documentProxy,
  pageNumber,
  scale = 1.0,
  rotation = 0,
  editorRotation = 0,
}: PDFPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);

  // Combine viewer rotation with editor rotation
  const totalRotation = rotation + editorRotation;

  useEffect(() => {
    let isMounted = true;
    let renderTask: any = null;

    const renderPage = async () => {
      if (!canvasRef.current || !textLayerRef.current) return;

      setIsRendering(true);
      setError(null);

      try {
        const page: PDFPageProxy = await documentProxy.getPage(pageNumber);
        
        if (!isMounted) {
          page.cleanup();
          return;
        }

        // Calculate viewport with scale and rotation
        const viewport = page.getViewport({ scale, rotation: totalRotation });

        // Store page size for annotation layer
        setPageSize({
          width: viewport.width / scale,
          height: viewport.height / scale,
        });

        // Prepare canvas with optimized DPI support
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d', {
          alpha: false,
          willReadFrequently: false,
        });
        
        if (!context) {
          throw new Error('Could not get canvas context');
        }

        // Limit DPR for large PDFs to improve performance
        // Use lower DPR for zoomed out views
        const baseDpr = window.devicePixelRatio || 1;
        const dpr = scale < 0.5 ? Math.min(baseDpr, 1.5) : Math.min(baseDpr, 2);
        
        // Set canvas size with DPI scaling
        canvas.width = viewport.width * dpr;
        canvas.height = viewport.height * dpr;
        
        // Set CSS size (actual display size)
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        
        // Scale context to match DPI
        context.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Render PDF page
        renderTask = page.render({
          canvasContext: context,
          viewport: viewport,
          intent: 'display',
        } as any);

        await renderTask.promise;

        // Only render text layer if not zoomed out too much (performance optimization)
        if (isMounted && textLayerRef.current && scale >= 0.5) {
          await renderTextLayer(page, viewport, textLayerRef.current);
        }

        if (isMounted) {
          setIsRendering(false);
        }

        page.cleanup();
      } catch (err: any) {
        if (isMounted && err?.name !== 'RenderingCancelledException') {
          console.error('Failed to render page:', err);
          setError('Failed to render page');
          setIsRendering(false);
        }
      }
    };

    const renderTextLayer = async (
      page: PDFPageProxy,
      viewport: any,
      container: HTMLDivElement
    ) => {
      // Clear previous text layer
      container.innerHTML = '';
      
      try {
        const textContent: any = await page.getTextContent();
        
        // Create text layer div
        container.style.width = `${viewport.width}px`;
        container.style.height = `${viewport.height}px`;
        
        // Limit text items for large pages (performance optimization)
        const maxTextItems = 1000;
        const items = textContent.items.slice(0, maxTextItems);
        
        // Render each text item
        items.forEach((item: any) => {
          if (!item.str) return;

          const textDiv = document.createElement('div');
          textDiv.textContent = item.str;
          
          // Apply transformation
          const tx = item.transform;
          const fontHeight = Math.sqrt((tx[2] * tx[2]) + (tx[3] * tx[3]));
          
          textDiv.style.position = 'absolute';
          textDiv.style.left = `${tx[4]}px`;
          textDiv.style.top = `${tx[5]}px`;
          textDiv.style.fontSize = `${fontHeight}px`;
          textDiv.style.fontFamily = item.fontName || 'sans-serif';
          textDiv.style.transform = `scaleX(${item.width / (item.str.length * fontHeight)})`;
          textDiv.style.transformOrigin = '0% 0%';
          textDiv.style.whiteSpace = 'pre';
          
          container.appendChild(textDiv);
        });
      } catch (err) {
        console.error('Failed to render text layer:', err);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [documentProxy, pageNumber, scale, totalRotation]);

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
        variant="outlined"
        sx={{
          position: 'relative',
          display: 'inline-block',
          lineHeight: 0,
          overflow: 'hidden',
          borderColor: 'rgba(0, 0, 0, 0.12)',
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.12)',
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
        {/* Text Layer for Selection */}
        <div
          ref={textLayerRef}
          className="textLayer"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            overflow: 'hidden',
            opacity: 0.2,
            lineHeight: 1,
            pointerEvents: 'auto',
            userSelect: 'text',
          }}
        />
        {/* Annotation Layer */}
        {pageSize && (
          <AnnotationLayer
            pageNumber={pageNumber}
            scale={scale}
            rotation={rotation}
            pageWidth={pageSize.width}
            pageHeight={pageSize.height}
          />
        )}
      </Paper>
    </Box>
  );
}
