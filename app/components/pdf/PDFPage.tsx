'use client';

import { useRef, useEffect, useState, type MouseEvent } from 'react';
import { Alert, Box, CircularProgress, Paper, Snackbar } from '@mui/material';
import { RenderingCancelledException, TextLayer } from 'pdfjs-dist';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import AnnotationLayer from './AnnotationLayer';
import { useAnnotations } from '../../context/AnnotationContext';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { editPDFTextWithAPI, listPDFImagesWithAPI, movePDFImageWithAPI, type PDFPlacedImage } from '../../lib/pdf-api';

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
  const { textEditMode, imageMoveMode } = usePDFEditor();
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
  const imageMoveActive = imageMoveMode && totalRotation === 0 && !!pdfDocument?.file;
  const sourceFile = pdfDocument?.file;
  const [images, setImages] = useState<PDFPlacedImage[]>([]);
  const [imageDrag, setImageDrag] = useState<{ index: number; startX: number; startY: number; dx: number; dy: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Load placed images of this page while image move mode is on.
  useEffect(() => {
    if (!imageMoveActive || !sourceFile) return;
    let cancelled = false;
    listPDFImagesWithAPI(sourceFile, pageNumber)
      .then((list) => {
        if (!cancelled) setImages(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) setNotice({ severity: 'error', message: err instanceof Error ? err.message : 'Gagal membaca gambar.' });
      });
    return () => {
      cancelled = true;
    };
  }, [imageMoveActive, sourceFile, pageNumber]);

  const finishImageDrag = async () => {
    const drag = imageDrag;
    setImageDrag(null);
    const overlay = overlayRef.current;
    const img = images.find((item) => item.index === drag?.index);
    if (!drag || !img || !overlay || !sourceFile) return;
    const rect = overlay.getBoundingClientRect();
    const dxPts = (drag.dx * img.pageWidth) / rect.width;
    const dyPts = (drag.dy * img.pageHeight) / rect.height;
    if (Math.abs(dxPts) < 0.5 && Math.abs(dyPts) < 0.5) return;
    try {
      const blob = await movePDFImageWithAPI(sourceFile, pageNumber, img.index, dxPts, dyPts);
      const moved = new File([blob], sourceFile.name.replace(/\.pdf$/i, '_moved.pdf'), {
        type: 'application/pdf',
      });
      await loadDocument(moved);
    } catch (err) {
      setNotice({ severity: 'error', message: err instanceof Error ? err.message : 'Gagal memindahkan gambar.' });
    }
  };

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
        {/* Image move overlay: drag placed images in image move mode */}
        {imageMoveActive && (
          <Box
            ref={overlayRef}
            sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            {images.map((img) => {
              const moving = imageDrag?.index === img.index;
              return (
                <Box
                  key={img.index}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setImageDrag({ index: img.index, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 });
                  }}
                  onPointerMove={(event) => {
                    setImageDrag((drag) =>
                      drag && drag.index === img.index
                        ? { ...drag, dx: event.clientX - drag.startX, dy: event.clientY - drag.startY }
                        : drag,
                    );
                  }}
                  onPointerUp={() => {
                    void finishImageDrag();
                  }}
                  sx={{
                    position: 'absolute',
                    left: `${(img.x / img.pageWidth) * 100}%`,
                    top: `${(img.y / img.pageHeight) * 100}%`,
                    width: `${(img.width / img.pageWidth) * 100}%`,
                    height: `${(img.height / img.pageHeight) * 100}%`,
                    border: '2px dashed',
                    borderColor: 'primary.main',
                    bgcolor: 'action.hover',
                    cursor: 'move',
                    pointerEvents: 'auto',
                    touchAction: 'none',
                    transform: moving ? `translate(${imageDrag.dx}px, ${imageDrag.dy}px)` : undefined,
                    zIndex: 2,
                  }}
                />
              );
            })}
          </Box>
        )}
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
