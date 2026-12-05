'use client';

import { useRef, useEffect, useState, type MouseEvent } from 'react';
import { Alert, Box, CircularProgress, Paper, Snackbar } from '@mui/material';
import { RenderingCancelledException, TextLayer } from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import AnnotationLayer from './AnnotationLayer';
import { useAnnotations } from '../../context/AnnotationContext';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { editPDFTextWithAPI } from '../../lib/pdf-api';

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
  const { document: pdfDocument, loadDocument } = usePDF();
  const { currentTool } = useAnnotations();
  const { textEditMode } = usePDFEditor();
  const [notice, setNotice] = useState<{ severity: 'warning' | 'error'; message: string } | null>(null);

  // Double-click a text span (select mode only) to edit it in place.
  const handleTextDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!textEditMode || !pdfDocument?.file) return;
    const span = event.target as HTMLElement;
    if (span.tagName !== 'SPAN' || span.isContentEditable) return;
    const original = span.textContent?.trim() ?? '';
    if (!original) return;

    let cancelled = false;
    span.contentEditable = 'true';
    span.spellcheck = false;
    const previousColor = span.style.color;
    span.style.color = '#000';
    span.style.background = '#fff';
    span.style.outline = '2px solid #1976d2';
    span.style.cursor = 'text';
    span.focus();
    const range = document.createRange();
    range.selectNodeContents(span);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);

    span.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        span.blur();
      } else if (e.key === 'Escape') {
        cancelled = true;
        span.blur();
      }
    });
    span.addEventListener('blur', () => {
      span.contentEditable = 'false';
      span.style.color = previousColor;
      span.style.background = '';
      span.style.outline = '';
      span.style.cursor = '';
      const next = (span.textContent ?? '').trim();
      if (cancelled || next === original || !next) {
        span.textContent = original;
        return;
      }
      void applyTextEdit(span, original, next);
    }, { once: true });
  };

  const applyTextEdit = async (span: HTMLElement, original: string, next: string) => {
    if (!pdfDocument?.file) return;
    try {
      const { blob, fits } = await editPDFTextWithAPI(pdfDocument.file, pageNumber, original, next);
      const edited = new File([blob], pdfDocument.file.name.replace(/\.pdf$/i, '_edited.pdf'), {
        type: 'application/pdf',
      });
      setNotice(fits ? null : { severity: 'warning', message: 'Teks baru terlalu panjang dan diperkecil. Periksa hasilnya.' });
      await loadDocument(edited);
    } catch (err) {
      span.textContent = original;
      setNotice({ severity: 'error', message: err instanceof Error ? err.message : 'Gagal mengedit teks.' });
    }
  };
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);

  // Combine viewer rotation with editor rotation
  const totalRotation = (rotation + editorRotation) % 360;
  // pdf.js viewport rotation is absolute: add the page native /Rotate

  useEffect(() => {
    let isMounted = true;
    let renderTask: ReturnType<PDFPageProxy['render']> | null = null;
    let textLayer: TextLayer | null = null;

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
        const viewport = page.getViewport({ scale, rotation: (page.rotate + totalRotation) % 360 });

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
          canvas: null,
          canvasContext: context,
          viewport: viewport,
          intent: 'display',
        });

        await renderTask.promise;

        if (isMounted && textLayerRef.current) {
          const container = textLayerRef.current;
          container.replaceChildren();

          // Keep selection aligned with PDF.js's viewport transforms.
          if (scale >= 0.5) {
            const textContent = await page.getTextContent();
            if (isMounted && textLayerRef.current === container) {
              const totalScaleFactor = viewport.scale * page.userUnit;
              container.style.setProperty('--scale-factor', String(viewport.scale));
              container.style.setProperty('--user-unit', String(page.userUnit));
              container.style.setProperty('--total-scale-factor', String(totalScaleFactor));
              container.style.setProperty('--scale-round-x', '1px');
              container.style.setProperty('--scale-round-y', '1px');

              textLayer = new TextLayer({
                textContentSource: textContent,
                container,
                viewport,
              });
              await textLayer.render();
            }
          }
        }

        if (isMounted) {
          setIsRendering(false);
        }

        page.cleanup();
      } catch (err: unknown) {
        if (isMounted && !(err instanceof RenderingCancelledException)) {
          console.error('Failed to render page:', err);
          setError('Failed to render page');
          setIsRendering(false);
        }
      }
    };

    renderPage();

    return () => {
      isMounted = false;
      textLayer?.cancel();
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
          borderColor: 'divider',
          bgcolor: '#fff',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.14)',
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
          onDoubleClick={handleTextDoubleClick}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            pointerEvents: 'auto',
            userSelect: 'text',
          }}
        />
        {/* Annotation Layer */}
        {pageSize && (
          <AnnotationLayer
            pageNumber={pageNumber}
            scale={scale}
            rotation={totalRotation}
            pageWidth={pageSize.width}
            pageHeight={pageSize.height}
          />
        )}
      </Paper>
      <Snackbar
        open={notice !== null}
        autoHideDuration={6000}
        onClose={() => setNotice(null)}
      >
        <Alert severity={notice?.severity ?? 'warning'} onClose={() => setNotice(null)}>
          {notice?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
